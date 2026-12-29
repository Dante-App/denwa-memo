"""社内サーバー設置版(ZIP)を作る。先に build_web.py を実行しておく。使い方: python3 build_kit.py"""
import hashlib, re, zipfile
from pathlib import Path
ROOT = Path(__file__).resolve().parent; APP, OUT = ROOT / "public/app", ROOT / "denwa-memo-intranet.zip"
sw = (APP / "sw.js").read_text("utf-8"); csp = re.search(r'const CSP="([^"]*)"', sw)[1]
HD = {k: csp if v == "CSP" else v[1:-1] for k, v in re.findall(r'"([A-Za-z-]+)":("[^"]*"|CSP)', sw)}
assert len(HD) == 7, HD
put = {f"app/{p.relative_to(APP).as_posix()}": p.read_bytes() for p in sorted(APP.rglob("*")) if p.is_file()}
esc = lambda s: s.replace("&", "&amp;").replace('"', "&quot;")
put["app/web.config"] = (ROOT / "kit/web.config").read_text("utf-8").replace("<!--HEADERS-->", "\n        ".join(f'<add name="{k}" value="{esc(v)}" />' for k, v in HD.items())).encode()
put["nginx.conf"] = (ROOT / "kit/nginx.conf").read_text("utf-8").replace("#HEADERS#", "\n    ".join(f'add_header {k} "{v}" always;' for k, v in HD.items())).encode()
put["設置手順.txt"] = (ROOT / "kit/設置手順.txt").read_text("utf-8").replace("\n", "\r\n").encode("utf-8-sig")
put["LICENSES.txt"] = (ROOT / "LICENSES.txt").read_bytes()
put["SHA256SUMS.txt"] = "".join(f"{hashlib.sha256(b).hexdigest()}  {n}\n" for n, b in put.items()).encode()
with zipfile.ZipFile(OUT, "w", zipfile.ZIP_STORED) as z:
    for n, b in put.items(): z.writestr(zipfile.ZipInfo("denwa-memo/" + n, (2026, 1, 1, 0, 0, 0)), b)
print(len(put), "ファイル", round(OUT.stat().st_size / 1e6), "MB"); print("SHA-256", hashlib.sha256(OUT.read_bytes()).hexdigest())
