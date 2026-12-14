#!/usr/bin/env python3
"""Add (or with --check, verify) the Log in script tag on every HTML page of the site.

Every tracked *.html gets  <script src="/clarvix-login.js?v=1" defer></script>  before </head>,
except pages that must not have it:
  - template.html (internal tooling, redirected to /)
  - demos/live/index.html, demos/whatsapp/index.html (redirected to /one, never served)
  - demos/*/embed.html (iframe copies inside /one)
Usage: python3 scripts/add-login-script.py [--check]
"""
import re, sys, subprocess, pathlib

root = pathlib.Path(__file__).resolve().parent.parent
TAG = '<script src="/clarvix-login.js?v=1" defer></script>'
EXCLUDE = {"template.html", "demos/live/index.html", "demos/whatsapp/index.html", "demos/live/embed.html", "demos/whatsapp/embed.html"}
files = [f for f in subprocess.check_output(["git", "ls-files", "--cached", "--others", "--exclude-standard", "*.html"], cwd=root, text=True).split("\n") if f and not f.startswith("node_modules/")]
files = [f for f in files if f not in EXCLUDE]
# "Resource moved" stubs (meta refresh + location.replace to freeutilitylab.com) never render: no login button there.
STUB = re.compile(r'http-equiv="refresh"', re.I)
files = [f for f in files if not STUB.search((root / f).read_text(encoding="utf-8"))]
missing = []
for f in files:
    p = root / f
    s = p.read_text(encoding="utf-8")
    if "/clarvix-login.js" in s:
        s2 = re.sub(r'<script src="/clarvix-login\.js[^"]*" defer></script>', TAG, s)
        if s2 != s and "--check" not in sys.argv: p.write_text(s2, encoding="utf-8")
        continue
    if "--check" in sys.argv:
        missing.append(f); continue
    if "</head>" in s:
        p.write_text(s.replace("</head>", TAG + "\n</head>", 1), encoding="utf-8")
    elif "<title>" in s:  # tolerant pages without an explicit </head> (e.g. demos/smartquote/classic)
        p.write_text(s.replace("<title>", TAG + "<title>", 1), encoding="utf-8")
    else:
        print("cannot place tag:", f); missing.append(f)
if missing:
    print("login script missing on:", ", ".join(missing)); sys.exit(1)
print("login script present on", len(files), "pages")
