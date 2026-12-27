from __future__ import annotations

import base64
import hashlib
import json
import os
import secrets
import time
import urllib.error
import urllib.parse
import urllib.request
from dataclasses import dataclass
from typing import Any
from uuid import UUID

from backend.core.errors import AppError
from backend.db.database import get_connection
from backend.db.repositories import ServiceRequestRepository, now_iso
from backend.services.adtech_control_tower import ALLOWED_PROVIDERS, READ_ONLY_PERMISSIONS, AdTechControlTowerService

STATE_TTL_SECONDS = 600
OUT_OF_SCOPE_PROVIDERS = {"meta_ads"}  # Meta (and Google Ads) stay out of the AdWatch scope.


def _fernet(previous: bool = False):
    name = "ADTECH_TOKEN_ENCRYPTION_KEY_PREVIOUS" if previous else "ADTECH_TOKEN_ENCRYPTION_KEY"
    key = os.getenv(name, "").strip()
    if not key:
        return None
    try:
        from cryptography.fernet import Fernet
        return Fernet(key.encode())
    except Exception as exc:
        raise AppError("token_encryption_not_configured", f"{name} is invalid", 503) from exc


def _encrypt(value: str | None) -> str | None:
    if not value:
        return None
    f = _fernet()
    if f is None:
        raise AppError("token_encryption_not_configured", "OAuth token storage requires ADTECH_TOKEN_ENCRYPTION_KEY", 503)
    return f.encrypt(value.encode()).decode()


def _decrypt(value: str | None) -> str | None:
    if not value:
        return None
    from cryptography.fernet import InvalidToken
    for previous in (False, True):
        f = _fernet(previous)
        if f is None:
            continue
        try:
            return f.decrypt(value.encode()).decode()
        except InvalidToken:
            continue
    raise AppError("token_decryption_failed", "Stored OAuth token could not be decrypted", 503)


def _check_scope(provider: str) -> None:
    if provider in OUT_OF_SCOPE_PROVIDERS:
        raise AppError("provider_out_of_scope", "This provider is outside the AdWatch scope", 403)
GOOGLE_AUTH = "https://accounts.google.com/o/oauth2/v2/auth"
GOOGLE_TOKEN = "https://oauth2.googleapis.com/token"
META_AUTH = "https://www.facebook.com/v20.0/dialog/oauth"
META_TOKEN = "https://graph.facebook.com/v20.0/oauth/access_token"


@dataclass(frozen=True)
class OAuthProvider:
    auth_url: str
    token_url: str
    client_id_env: str
    client_secret_env: str
    scopes: tuple[str, ...]


PROVIDERS = {
    "ga4": OAuthProvider(GOOGLE_AUTH, GOOGLE_TOKEN, "ADTECH_GOOGLE_CLIENT_ID", "ADTECH_GOOGLE_CLIENT_SECRET", ("https://www.googleapis.com/auth/analytics.readonly",)),
    "search_console": OAuthProvider(GOOGLE_AUTH, GOOGLE_TOKEN, "ADTECH_GOOGLE_CLIENT_ID", "ADTECH_GOOGLE_CLIENT_SECRET", ("https://www.googleapis.com/auth/webmasters.readonly",)),
    "gtm": OAuthProvider(GOOGLE_AUTH, GOOGLE_TOKEN, "ADTECH_GOOGLE_CLIENT_ID", "ADTECH_GOOGLE_CLIENT_SECRET", ("https://www.googleapis.com/auth/tagmanager.readonly",)),
    "meta_ads": OAuthProvider(META_AUTH, META_TOKEN, "ADTECH_META_APP_ID", "ADTECH_META_APP_SECRET", ("ads_read",)),
}


def _configured_redirect(redirect_uri: str | None) -> str:
    configured = os.getenv("ADTECH_OAUTH_REDIRECT_URI", "").strip()
    if not configured or not redirect_uri or redirect_uri != configured:
        raise AppError("oauth_redirect_not_configured", "Use the exact ADTECH_OAUTH_REDIRECT_URI configured by the operator", 400)
    parsed = urllib.parse.urlparse(redirect_uri)
    if parsed.scheme != "https" and parsed.hostname not in {"localhost", "127.0.0.1"}:
        raise AppError("oauth_redirect_insecure", "OAuth redirect URI must use HTTPS", 400)
    return configured


def _hash_state(state: str) -> str:
    return hashlib.sha256(state.encode()).hexdigest()


def _pkce_verifier() -> str:
    return base64.urlsafe_b64encode(secrets.token_bytes(32)).rstrip(b"=").decode()


def _pkce_challenge(verifier: str) -> str:
    return base64.urlsafe_b64encode(hashlib.sha256(verifier.encode()).digest()).rstrip(b"=").decode()


class AdTechOAuthService:
    def __init__(self, request_repo: ServiceRequestRepository, control_tower: AdTechControlTowerService) -> None:
        self.request_repo = request_repo
        self.control_tower = control_tower

    def start(self, request_id: UUID, provider: str, redirect_uri: str | None) -> dict[str, Any]:
        request = self.request_repo.get(request_id)
        if request.service_type.value != "adtech_control_tower":
            raise AppError("service_type_mismatch", "Request is not an AdTech request", 400)
        _check_scope(provider)
        config = PROVIDERS.get(provider)
        if not config:
            raise AppError("unsupported_provider", f"Provider must be one of {sorted(ALLOWED_PROVIDERS)}", 400)
        if _fernet() is None:
            raise AppError("token_encryption_not_configured", "OAuth token storage requires ADTECH_TOKEN_ENCRYPTION_KEY", 503)
        client_id = os.getenv(config.client_id_env, "").strip()
        if not client_id or not os.getenv(config.client_secret_env, "").strip():
            raise AppError("oauth_not_configured", f"OAuth credentials for {provider} are not configured", 503)
        callback = _configured_redirect(redirect_uri)
        state = secrets.token_urlsafe(32)
        verifier = _pkce_verifier()
        now = time.time()
        expires_at = str(now + STATE_TTL_SECONDS)
        conn = get_connection()
        conn.execute("DELETE FROM adtech_oauth_states WHERE expires_at < ?", (str(now),))
        conn.execute("INSERT INTO adtech_oauth_states VALUES (?, ?, ?, ?, ?, ?, ?)", (_hash_state(state), str(request_id), provider, verifier, callback, expires_at, now_iso()))
        conn.commit(); conn.close()
        params = {"client_id": client_id, "redirect_uri": callback, "response_type": "code", "scope": " ".join(config.scopes), "state": state, "code_challenge": _pkce_challenge(verifier), "code_challenge_method": "S256"}
        if provider == "meta_ads":
            params["auth_type"] = "rerequest"
        return {"authorization_url": config.auth_url + "?" + urllib.parse.urlencode(params), "provider": provider, "expires_in": STATE_TTL_SECONDS, "read_only": True, "permissions": [READ_ONLY_PERMISSIONS[provider]]}

    @staticmethod
    def _post_form(url: str, values: dict[str, str]) -> dict[str, Any]:
        request = urllib.request.Request(url, data=urllib.parse.urlencode(values).encode(), headers={"Accept": "application/json", "User-Agent": "Clarvix-AdWatch/1.0"}, method="POST")
        try:
            with urllib.request.urlopen(request, timeout=15) as response:
                payload = json.loads(response.read().decode())
        except (urllib.error.URLError, TimeoutError, ValueError) as exc:
            raise AppError("oauth_provider_unavailable", "OAuth provider could not be contacted", 502) from exc
        if not isinstance(payload, dict) or payload.get("error"):
            raise AppError("oauth_exchange_failed", "OAuth authorization code was rejected", 400)
        return payload

    def callback(self, code: str, state: str) -> dict[str, Any]:
        if not code or not state:
            raise AppError("oauth_callback_invalid", "OAuth code and state are required", 400)
        conn = get_connection()
        row = conn.execute("SELECT request_id, provider, code_verifier, redirect_uri, expires_at FROM adtech_oauth_states WHERE state_hash = ?", (_hash_state(state),)).fetchone()
        if row:
            conn.execute("DELETE FROM adtech_oauth_states WHERE state_hash = ?", (_hash_state(state),)); conn.commit()
        conn.close()
        if not row or float(row[4]) < time.time():
            raise AppError("oauth_state_invalid", "OAuth state is invalid or expired", 400)
        _check_scope(row[1])
        provider = PROVIDERS[row[1]]
        client_id = os.getenv(provider.client_id_env, "").strip()
        client_secret = os.getenv(provider.client_secret_env, "").strip()
        if not client_id or not client_secret:
            raise AppError("oauth_not_configured", f"OAuth credentials for {row[1]} are not configured", 503)
        values = {"client_id": client_id, "client_secret": client_secret, "code": code, "redirect_uri": row[3], "grant_type": "authorization_code", "code_verifier": row[2]}
        token = self._post_form(provider.token_url, values)
        access_token = token.get("access_token")
        if not isinstance(access_token, str) or not access_token:
            raise AppError("oauth_exchange_failed", "Provider returned no access token", 400)
        identity = self._verify_read_only(row[1], access_token)
        # Tokens are persisted only encrypted (Fernet) and bound to this request + provider + account.
        external_ref = str(identity.get("id") or identity.get("property") or identity.get("name") or "verified-account")
        expires_in = token.get("expires_in")
        expires_at = str(time.time() + float(expires_in)) if isinstance(expires_in, (int, float)) else None
        refresh = token.get("refresh_token") if isinstance(token.get("refresh_token"), str) else None
        conn = get_connection()
        conn.execute(
            """INSERT INTO adtech_oauth_tokens (id, request_id, provider, external_account_ref, access_ciphertext, refresh_ciphertext, key_version, scopes, expires_at, status, created_at, updated_at)
               VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?, 'active', ?, ?)
               ON CONFLICT(request_id, provider, external_account_ref) DO UPDATE SET access_ciphertext=excluded.access_ciphertext,
                 refresh_ciphertext=COALESCE(excluded.refresh_ciphertext, adtech_oauth_tokens.refresh_ciphertext), expires_at=excluded.expires_at,
                 status='active', last_error=NULL, revoked_at=NULL, updated_at=excluded.updated_at""",
            (secrets.token_hex(16), row[0], row[1], external_ref, _encrypt(access_token), _encrypt(refresh), " ".join(provider.scopes), expires_at, now_iso(), now_iso()),
        )
        conn.commit(); conn.close()
        connection = self.control_tower.register_connection(UUID(row[0]), row[1], external_ref, f"oauth:{row[1]}:{hashlib.sha256(external_ref.encode()).hexdigest()[:16]}", verification=identity)
        return {"connection": connection, "verification": identity, "read_only": True, "token_stored": True, "refresh_token_stored": bool(refresh)}

    @staticmethod
    def _verify_read_only(provider: str, access_token: str) -> dict[str, Any]:
        if provider == "meta_ads":
            url = "https://graph.facebook.com/v20.0/me?fields=id,name"
        elif provider == "ga4":
            url = "https://analyticsadmin.googleapis.com/v1alpha/accountSummaries"
        elif provider == "search_console":
            url = "https://www.googleapis.com/webmasters/v3/sites"
        else:
            url = "https://www.googleapis.com/tagmanager/v2/accounts"
        request = urllib.request.Request(url, headers={"Authorization": f"Bearer {access_token}", "Accept": "application/json", "User-Agent": "Clarvix-AdWatch/1.0"})
        try:
            with urllib.request.urlopen(request, timeout=15) as response:
                data = json.loads(response.read().decode())
        except (urllib.error.URLError, TimeoutError, ValueError) as exc:
            raise AppError("oauth_verification_failed", "Read-only provider verification failed", 502) from exc
        if not isinstance(data, dict):
            raise AppError("oauth_verification_failed", "Provider returned an invalid response", 502)
        return {"provider": provider, "verified": True, "account": data}

    def _token_row(self, request_id: UUID, provider: str):
        conn = get_connection()
        row = conn.execute("SELECT id, access_ciphertext, refresh_ciphertext, expires_at, status FROM adtech_oauth_tokens WHERE request_id=? AND provider=? ORDER BY updated_at DESC LIMIT 1", (str(request_id), provider)).fetchone()
        conn.close()
        return row

    def access_token(self, request_id: UUID, provider: str) -> str:
        """Return a usable access token for this client/provider, refreshing if expired. Marks needs_reauth on failure."""
        _check_scope(provider)
        self.control_tower._request(request_id)
        row = self._token_row(request_id, provider)
        if not row or row[4] != "active":
            raise AppError("oauth_reauthorization_required", "Provider connection requires authorization", 409)
        if row[3] is None or float(row[3]) > time.time() + 60:
            return _decrypt(row[1])
        return self.refresh(request_id, provider)

    def refresh(self, request_id: UUID, provider: str) -> str:
        _check_scope(provider)
        row = self._token_row(request_id, provider)
        if not row or not row[2] or row[4] == "revoked":
            self._mark(request_id, provider, "needs_reauth", "refresh_token_missing")
            raise AppError("oauth_reauthorization_required", "Provider connection requires reauthorization", 409)
        config = PROVIDERS[provider]
        try:
            token = self._post_form(config.token_url, {"client_id": os.getenv(config.client_id_env, ""), "client_secret": os.getenv(config.client_secret_env, ""), "grant_type": "refresh_token", "refresh_token": _decrypt(row[2])})
        except AppError as exc:
            self._mark(request_id, provider, "needs_reauth", exc.code)
            raise AppError("oauth_reauthorization_required", "Provider refused token refresh; reauthorization required", 409) from exc
        access = token.get("access_token")
        if not isinstance(access, str) or not access:
            self._mark(request_id, provider, "needs_reauth", "refresh_no_access_token")
            raise AppError("oauth_reauthorization_required", "Provider returned no access token", 409)
        expires_in = token.get("expires_in")
        conn = get_connection()
        conn.execute("UPDATE adtech_oauth_tokens SET access_ciphertext=?, expires_at=?, status='active', last_error=NULL, updated_at=? WHERE id=?",
                     (_encrypt(access), str(time.time() + float(expires_in)) if isinstance(expires_in, (int, float)) else None, now_iso(), row[0]))
        conn.commit(); conn.close()
        return access

    @staticmethod
    def _mark(request_id: UUID, provider: str, status: str, error: str | None) -> None:
        conn = get_connection()
        conn.execute("UPDATE adtech_oauth_tokens SET status=?, last_error=?, updated_at=? WHERE request_id=? AND provider=?", (status, error, now_iso(), str(request_id), provider))
        conn.commit(); conn.close()

    def revoke(self, request_id: UUID, provider: str) -> dict:
        _check_scope(provider)
        self.control_tower._request(request_id)
        row = self._token_row(request_id, provider)
        if not row:
            raise AppError("connection_not_found", "No stored provider authorization for this request", 404)
        provider_revoked = False
        if provider != "meta_ads":
            try:
                self._post_form("https://oauth2.googleapis.com/revoke", {"token": _decrypt(row[2] or row[1]) or ""})
                provider_revoked = True
            except AppError:
                provider_revoked = False
        conn = get_connection()
        conn.execute("UPDATE adtech_oauth_tokens SET status='revoked', access_ciphertext=NULL, refresh_ciphertext=NULL, revoked_at=?, updated_at=? WHERE id=?", (now_iso(), now_iso(), row[0]))
        conn.execute("UPDATE adtech_connections SET status='revoked' WHERE request_id=? AND provider=?", (str(request_id), provider))
        conn.commit(); conn.close()
        return {"request_id": str(request_id), "provider": provider, "status": "revoked", "provider_revoked": provider_revoked}

    def rotate_encryption(self) -> dict:
        """Re-encrypt stored tokens with the current key (after moving the old key to ADTECH_TOKEN_ENCRYPTION_KEY_PREVIOUS)."""
        conn = get_connection()
        rows = conn.execute("SELECT id, access_ciphertext, refresh_ciphertext FROM adtech_oauth_tokens WHERE status != 'revoked'").fetchall()
        count = 0
        for r in rows:
            conn.execute("UPDATE adtech_oauth_tokens SET access_ciphertext=?, refresh_ciphertext=?, key_version=key_version+1, updated_at=? WHERE id=?", (_encrypt(_decrypt(r[1])), _encrypt(_decrypt(r[2])), now_iso(), r[0]))
            count += 1
        conn.commit(); conn.close()
        return {"rotated": count}

    def status(self, request_id: UUID) -> list[dict]:
        self.control_tower._request(request_id)
        conn = get_connection()
        rows = conn.execute("SELECT provider, external_account_ref, status, expires_at, last_error, updated_at FROM adtech_oauth_tokens WHERE request_id=?", (str(request_id),)).fetchall()
        conn.close()
        out = []
        for r in rows:
            expired = r[3] is not None and float(r[3]) <= time.time()
            out.append({"provider": r[0], "external_account_ref": r[1], "status": r[2], "expired": expired, "last_error": r[4], "updated_at": r[5]})
        return out
