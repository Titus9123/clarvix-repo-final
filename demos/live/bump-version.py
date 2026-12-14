#!/usr/bin/env python3
"""Version the live demo's static assets so browsers drop stale cached copies.

Usage (from the live demo folder, i.e. the folder that holds index.html + assets/):
    python3 bump-version.py 1.13.1          # set/replace the version
    python3 bump-version.py --check         # verify every reference carries the same version

Touches:
  - index.html: href/src of assets/app.js, assets/demo.css, heebo.css (if present), assets/*.css|js
  - assets/*.js: every relative ES-module import ("./x.js" -> "./x.js?v=VERSION")
  - heebo.css (if present): url("fonts/*.woff2") -> url("fonts/*.woff2?v=VERSION")
Idempotent: an existing ?v=... is replaced, never duplicated.
Bump VERSION on every release (1.13.2, 1.14.0, ...).
"""
import re, sys, pathlib

root = pathlib.Path(__file__).resolve().parent
args = sys.argv[1:]
check = args == ["--check"]
if not check and len(args) != 1:
    print(__doc__); sys.exit(2)
V = None if check else args[0]
if V is not None and not re.fullmatch(r"[0-9A-Za-z._-]+", V):
    sys.exit("bad version: " + V)

Q = r"(?:\?v=[0-9A-Za-z._-]+)?"
changed = []

def rewrite(path, patterns):
    s = path.read_text(encoding="utf-8"); o = s
    for rx in patterns:
        def rep(m):
            return m.group(1) + "?v=" + V + m.group(2)
        s = re.sub(rx, rep, s)
    if s != o:
        path.write_text(s, encoding="utf-8"); changed.append(str(path.relative_to(root)))
    return s

idx = root / "index.html"
html_rx = [r'((?:href|src)="(?:\./)?(?:assets/)?[A-Za-z0-9_.-]+\.(?:js|css))' + Q + r'(")']
imp_rx = [r'''((?:from|import)\s*\(?\s*["']\./[A-Za-z0-9_.-]+\.js)''' + Q + r'''(["'])''']
font_rx = [r'(url\(["\']?fonts/[A-Za-z0-9_.-]+\.woff2)' + Q + r'(["\']?\))']

if not check:
    rewrite(idx, html_rx)
    for f in sorted((root / "assets").glob("*.js")):
        rewrite(f, imp_rx)
    if (root / "heebo.css").exists():
        rewrite(root / "heebo.css", font_rx)
    print("version", V, "written to:", ", ".join(changed) or "(nothing changed)")

# audit
problems = []; versions = set()
def audit(path, rx_all):
    s = path.read_text(encoding="utf-8")
    for m in re.finditer(rx_all, s):
        v = m.group(2)
        if not v: problems.append(f"{path.relative_to(root)}: unversioned {m.group(1)}")
        else: versions.add(v[3:])
audit(idx, r'((?:href|src)="(?:\./)?(?:assets/)?[A-Za-z0-9_.-]+\.(?:js|css))(\?v=[0-9A-Za-z._-]+)?"')
for f in sorted((root / "assets").glob("*.js")):
    audit(f, r'''((?:from|import)\s*\(?\s*["']\./[A-Za-z0-9_.-]+\.js)(\?v=[0-9A-Za-z._-]+)?["']''')
if (root / "heebo.css").exists():
    audit(root / "heebo.css", r'(url\(["\']?fonts/[A-Za-z0-9_.-]+\.woff2)(\?v=[0-9A-Za-z._-]+)?')
# fix audit capture for js: group 2 may be the closing quote
problems = [p for p in problems]
if len(versions) > 1: problems.append("mixed versions: " + ", ".join(sorted(versions)))
if problems:
    print("CHECK FAILED"); print("\n".join(problems)); sys.exit(1)
print("check OK, version", ", ".join(versions) or "(none)")
