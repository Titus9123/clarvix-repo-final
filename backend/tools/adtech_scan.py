from __future__ import annotations

import ipaddress
import re
import socket
from html.parser import HTMLParser
from urllib.parse import urljoin, urlparse
from urllib.request import HTTPRedirectHandler, Request, build_opener


class _Parser(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.links: list[str] = []
        self.forms = 0
        self.form_details: list[dict[str, str]] = []
        self.scripts: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        attrs_dict = dict(attrs)
        if tag == "a" and attrs_dict.get("href"):
            self.links.append(attrs_dict["href"] or "")
        if tag == "form":
            self.forms += 1
            self.form_details.append({k: v or "" for k, v in attrs if k in {"action", "method", "id", "name"}})
        if tag == "script" and attrs_dict.get("src"):
            self.scripts.append(attrs_dict["src"] or "")


def _finding(code: str, severity: str, title: str, evidence: str, recommendation: str) -> dict:
    return {"code": code, "severity": severity, "title": title, "evidence": evidence, "recommendation": recommendation}


def _public_hostname(hostname: str) -> bool:
    hostname = (hostname or "").rstrip(".").lower()
    if hostname in {"localhost", "localhost.localdomain"} or hostname.endswith(".localhost"):
        return False
    try:
        addresses = {info[4][0] for info in socket.getaddrinfo(hostname, None, type=socket.SOCK_STREAM)}
    except socket.gaierror as exc:
        raise ValueError("website_url hostname could not be resolved") from exc
    return bool(addresses) and all(ipaddress.ip_address(address).is_global for address in addresses)


def _validate_public_url(url: str, expected_origin: tuple[str, str, int | None] | None = None) -> tuple[str, str, int | None]:
    parsed = urlparse(url)
    if parsed.scheme not in {"http", "https"} or not parsed.hostname or parsed.username or parsed.password:
        raise ValueError("website_url must be an http(s) URL without embedded credentials")
    hostname = parsed.hostname.rstrip(".").lower()
    origin = (parsed.scheme.lower(), hostname, parsed.port)
    if expected_origin is not None and origin != expected_origin:
        raise ValueError("public scan redirects and links must remain on the original origin")
    if not _public_hostname(hostname):
        raise ValueError("website_url must resolve to a public host")
    return origin


class _SafeRedirectHandler(HTTPRedirectHandler):
    def __init__(self, origin: tuple[str, str, int | None]) -> None:
        super().__init__()
        self.origin = origin

    def redirect_request(self, req, fp, code, msg, headers, newurl):  # type: ignore[no-untyped-def]
        _validate_public_url(newurl, self.origin)
        return super().redirect_request(req, fp, code, msg, headers, newurl)


class PublicAdTechScanner:
    """Fetches a bounded set of public HTML pages; never submits forms or leaves the host."""

    def __init__(self, timeout: int = 12, max_pages: int = 5) -> None:
        self.timeout, self.max_pages = timeout, max_pages

    def scan(self, start_url: str) -> dict:
        origin = _validate_public_url(start_url)
        opener = build_opener(_SafeRedirectHandler(origin))
        queue, visited, pages, failures = [start_url], set(), [], []
        while queue and len(pages) < self.max_pages:
            url = queue.pop(0).split("#", 1)[0]
            if url in visited:
                continue
            try:
                _validate_public_url(url, origin)
            except (ValueError, socket.error):
                continue
            visited.add(url)
            try:
                req = Request(url, headers={"User-Agent": "Clarvix-AdTower/1.0 public-scan"})
                with opener.open(req, timeout=self.timeout) as response:
                    _validate_public_url(response.geturl(), origin)
                    if "text/html" not in response.headers.get("Content-Type", ""):
                        continue
                    body = response.read(1_500_000).decode("utf-8", errors="replace")
            except Exception as exc:
                failures.append({"url": url, "kind": type(exc).__name__})
                continue
            pages.append((url, body))
            parser = _Parser(); parser.feed(body)
            for link in parser.links:
                absolute = urljoin(url, link).split("#", 1)[0]
                try:
                    _validate_public_url(absolute, origin)
                except (ValueError, socket.error):
                    continue
                if absolute not in visited:
                    queue.append(absolute)
        if not pages:
            raise RuntimeError("public scan could not fetch an HTML page")
        html = "\n".join(body for _, body in pages).lower()
        text = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", html))
        ga = bool(re.search(r"gtag\(|google-analytics|googletagmanager|g-[a-z0-9_-]{6,}", html))
        gtm = "googletagmanager.com/gtm.js" in html or "gtm-" in html
        meta = "connect.facebook.net" in html or "fbq(" in html
        consent = bool(re.search(r"cookie|consent|cmp|privacy", text))
        form_details = [form for body_url, body in pages for parser in [_Parser()] for _ in [parser.feed(body)] for form in parser.form_details]
        script_urls = [urljoin(start_url, src) for body_url, body in pages for parser in [_Parser()] for _ in [parser.feed(body)] for src in parser.scripts]
        form = bool(form_details)
        phone = bool(re.search(r"tel:|\+?\d[\d ()-]{7,}", html))
        whatsapp = "wa.me" in html or "whatsapp" in text
        findings = []
        if not ga and not gtm:
            findings.append(_finding("tracking_missing", "high", "No visible analytics/tag manager signal", "GA4/GTM markers were not found.", "Verify GA4 and GTM with read-only access before relying on paid conversion data."))
        if (ga or gtm) and not consent:
            findings.append(_finding("consent_signal_missing", "medium", "Consent signal is not visible", "Tracking markers exist but no consent/CMP signal was found.", "Review consent implementation and regional measurement behavior."))
        if not meta:
            findings.append(_finding("meta_pixel_missing", "medium", "Meta pixel signal not found", "No fbq/connect.facebook.net marker was found.", "Confirm whether Meta Ads is used; if so, verify pixel and event mapping."))
        if not form and not phone and not whatsapp:
            findings.append(_finding("lead_route_missing", "high", "No obvious lead route", "No form, phone link, or WhatsApp route was found.", "Expose and test one primary inquiry path above the fold."))
        if form:
            invalid_forms = [item for item in form_details if not item.get("action")]
            if invalid_forms:
                findings.append(_finding("form_action_missing", "high", "Lead form has no explicit action", f"{len(invalid_forms)} form(s) have no action attribute; browser behavior may not match the intended intake route.", "Configure an explicit intake endpoint and test it without submitting a real lead."))
        return {"url": start_url, "pages_scanned": len(pages), "partial": bool(failures), "page_failures": failures, "signals": {"ga4_or_gtm": ga or gtm, "ga4": ga, "gtm": gtm, "meta_pixel": meta, "consent_signal": consent, "lead_form": form, "phone": phone, "whatsapp": whatsapp}, "forms": form_details, "script_urls": script_urls[:100], "findings": findings}
