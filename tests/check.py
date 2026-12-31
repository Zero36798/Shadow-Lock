"""Checks that every referenced file exists and every script parses. Run: python3 tests/check.py"""
import glob, json, os, re, subprocess, sys

os.chdir(os.path.join(os.path.dirname(__file__), ".."))
missing = []
def need(path, source):
    if not os.path.isfile(os.path.normpath(path)):
        missing.append(f"{source}: {path}")

for page in glob.glob("*.html"):
    for ref in re.findall(r'<(?:script|link|img)\b[^>]*?\b(?:src|href)="([^"#?:]+)', open(page, encoding="utf-8").read()):
        need(ref, page)
m = json.load(open("manifest.json", encoding="utf-8"))
worker = m["background"]["service_worker"]
need(worker, "manifest.json")
for entry in m["content_scripts"]:
    for ref in entry.get("js", []) + entry.get("css", []):
        need(ref, "manifest.json")
for ref in m.get("icons", {}).values():
    need(ref, "manifest.json")
for call in re.findall(r"importScripts\((.*?)\)", open(worker, encoding="utf-8").read()):
    for ref in re.findall(r'"([^"]+)"', call):
        need(os.path.join(os.path.dirname(worker), ref), worker)
for script in glob.glob("src/**/*.js", recursive=True):
    if subprocess.run(["node", "--check", script], capture_output=True).returncode:
        missing.append(f"syntax error: {script}")
print("\n".join(missing) or "All checks passed")
sys.exit(1 if missing else 0)
