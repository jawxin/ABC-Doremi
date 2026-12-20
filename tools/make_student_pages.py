"""Generate one HTML page per student from index.html.

Usage (from the site root):  python tools/make_student_pages.py
For every file listed in data/students.json (e.g. "abner.json") it writes
"abner.html", a copy of index.html that loads only that student's data.
"""
import io
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
manifest = json.load(io.open(os.path.join(ROOT, "data", "students.json"), encoding="utf-8"))
files = [f if isinstance(f, str) else f.get("file") for f in manifest]
files = [f for f in files if f]
index = io.open(os.path.join(ROOT, "index.html"), encoding="utf-8").read()
marker = '<script src="assets/app.js"></script>'
assert marker in index, "index.html marker not found"

for f in files:
    base = os.path.splitext(os.path.basename(f))[0]
    page = index.replace(
        marker,
        '<script>window.STUDENT_FILE = %s;</script>\n  %s' % (json.dumps(f), marker),
    )
    out = os.path.join(ROOT, base + ".html")
    io.open(out, "w", encoding="utf-8").write(page)
    print("wrote", base + ".html", "->", f)
