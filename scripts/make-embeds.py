#!/usr/bin/env python3
"""Generate the iframe copies of the two demos that /one embeds.

/demos/live/ and /demos/whatsapp/ are 301-redirected to /one (see _redirects), so the page that
/one loads inside its iframe must live at another path:

    demos/live/index.html      -> demos/live/embed.html
    demos/whatsapp/index.html  -> demos/whatsapp/embed.html

The embed copies are derived from index.html (so round-N fixes to index.html flow through), with these changes only:
  - no canonical / hreflang / og / twitter tags, and <meta name="robots" content="noindex,nofollow">
  - <base target="_top"> so brand / catalog links leave the frame instead of loading inside it
  - live: <script src="/demos/live/embed-bridge.js"> sends cross-origin navigations (sign-up / convert) to the top window; assets/app.js is not modified
  - whatsapp: admin link opens in a new tab, and demos/whatsapp/embed.css hides the "back to catalog" link

Usage:  python3 scripts/make-embeds.py          # (re)write the embed files
        python3 scripts/make-embeds.py --check  # exit 1 if an embed file is stale (run by scripts/verify-catalog.js)
Workflow for a demo release: python3 demos/live/bump-version.py X.Y.Z && python3 scripts/make-embeds.py
"""
import re, sys, pathlib

root = pathlib.Path(__file__).resolve().parent.parent
DROP = re.compile(r'^<(?:link rel="(?:canonical|alternate)"|meta (?:property="(?:og|twitter):|name="twitter:|name="robots")).*?>\s*$', re.M)

def derive(src: str, kind: str) -> str:
    s = DROP.sub("", src)
    s = re.sub(r"\n{2,}", "\n", s)
    head_inject = '<meta name="robots" content="noindex,nofollow"><base target="_top">\n'
    s = re.sub(r"(<meta charset=\"utf-?8\">)", lambda m: m.group(1) + "\n" + head_inject.rstrip("\n"), s, count=1, flags=re.I)
    if kind == "live":
        # demos/live/assets/app.js (owned by the demo releases) is NOT edited: cross-origin navigations (sign-up) are moved to the top window by this bridge
        s = s.replace("</head>", '<script src="/demos/live/embed-bridge.js?v=1"></script>\n</head>', 1)
    if kind == "whatsapp":
        s = s.replace('<a class="admin-link" href="/demos/whatsapp/admin/">', '<a class="admin-link" href="/demos/whatsapp/admin/" target="_blank" rel="noopener">')
        s = s.replace("</head>", '<link rel="stylesheet" href="/demos/whatsapp/embed.css?v=1">\n</head>', 1)
    return s

JOBS = [("demos/live/index.html", "demos/live/embed.html", "live"),
        ("demos/whatsapp/index.html", "demos/whatsapp/embed.html", "whatsapp")]

bad = []
for src, dst, kind in JOBS:
    want = derive((root / src).read_text(encoding="utf-8"), kind)
    p = root / dst
    if "--check" in sys.argv:
        if not p.exists() or p.read_text(encoding="utf-8") != want:
            bad.append(dst)
    else:
        p.write_text(want, encoding="utf-8"); print("wrote", dst)
if bad:
    print("STALE embed files (run python3 scripts/make-embeds.py):", ", ".join(bad)); sys.exit(1)
if "--check" in sys.argv: print("embeds up to date")
