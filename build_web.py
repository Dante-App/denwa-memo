"""公開用フォルダー(public)を作る。使い方: python3 build_web.py モデルのフォルダー onnxruntime-webのdistフォルダー [test]
test を付けるとテスト環境用(public-test)になる。音声認識のデータは本番の物を使うので入れない"""
import gzip, hashlib, json, os, re, shutil, sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
ROOT, MODEL, ORT, STEP = Path(__file__).resolve().parent, Path(sys.argv[1]), Path(sys.argv[2]), 24 * 1024 * 1024  # 1ファイル25MiBまでの置き場所に合わせる
TEST = sys.argv[3:] == ["test"]
OUT = ROOT / ("public-test" if TEST else "public")


def pack(a):
    name, i, off, out = a
    with open(MODEL / name, "rb") as f:
        f.seek(off); r = f.read(STEP); b = gzip.compress(r, 6, mtime=0)
    n = f"{name}.{i:02d}.part"; (out / n).write_bytes(b)
    return {"f": n, "n": len(b), "u": len(r), "h": hashlib.sha256(b).hexdigest()}


def pack_model():
    files, ex = [], ProcessPoolExecutor()
    for n in ("tokens.txt", "silero_vad.onnx", "head.onnx", "layer.onnx", "tail.onnx", "plan.json", "layers.bin"):
        s = (MODEL / n).stat().st_size
        files.append({"name": n, "size": s, "parts": list(ex.map(pack, [(n, i, o, OUT / "app/model") for i, o in enumerate(range(0, s, STEP))]))})
    v = hashlib.sha256(json.dumps(files).encode()).hexdigest()[:12]
    (OUT / "app/model/manifest.json").write_text(json.dumps({"version": v, "files": files}))


def mark_test():
    """テスト環境の印を付け、本番の設定・保存と混ざらないようにし、検索に出ないようにする"""
    def put(f, a, b):
        p = OUT / f; s = p.read_text("utf-8"); assert s.count(a) == 1, (f, a); p.write_text(s.replace(a, b), "utf-8")
    put("app/env.js", 'env:"prod",model:"./model/"', 'env:"test",model:"../../app/model/"')
    put("app/sw.js", 'HEAD="denwa-app-"', 'HEAD="denwa-test-"')
    put("app/app.webmanifest", '"name": "電話メモ",', '"name": "電話メモ(テスト)",'); put("app/app.webmanifest", '"short_name": "電話メモ"', '"short_name": "メモ(テスト)"')
    for p in OUT.rglob("*.html"):
        s = p.read_text("utf-8"); p.write_text(s.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<meta name="robots" content="noindex">', 1), "utf-8")


if __name__ == "__main__":
    if OUT.exists():
        shutil.rmtree(OUT)
    shutil.copytree(ROOT / "site", OUT); shutil.copytree(ROOT / "web/app", OUT / "app")
    h = (ROOT / "app/index.html").read_text("utf-8")
    (OUT / "app/engine.js").write_text(re.search(r'<script id="engine">([\s\S]*?)</script>', h)[1].strip() + "\n", "utf-8")
    shutil.copy(ROOT / "app/jusho.txt", OUT / "app/jusho.txt")
    shutil.copy(ROOT / "LICENSES.txt", OUT / "LICENSES.txt")
    (OUT / "app/ort").mkdir(); (OUT / "app/model").mkdir()
    for f in ("ort.wasm.min.mjs", "ort-wasm-simd-threaded.mjs", "ort-wasm-simd-threaded.wasm"):
        shutil.copy(ORT / f, OUT / "app/ort" / f)
    if TEST:
        shutil.rmtree(OUT / "app/model"); mark_test()
    else:
        pack_model()
    # 部品を保存する入れ物の名前を中身に合わせ、更新が必ず届くようにする
    d = hashlib.sha256(b"".join(p.read_bytes() for p in sorted((OUT / "app").glob("*.*")))).hexdigest()[:10]
    p = OUT / "app/sw.js"; p.write_text(p.read_text("utf-8").replace('NAME=HEAD+"1"', f'NAME=HEAD+"{d}"'), "utf-8")
    sw = p.read_text("utf-8"); csp = re.search(r'const CSP="([^"]*)"', sw)[1]
    (OUT / "_headers").write_text("/app/*\n" + "".join(f"  {k}: {csp if v == 'CSP' else v[1:-1]}\n" for k, v in re.findall(r'"([A-Za-z-]+)":("[^"]*"|CSP)', sw)))
    (OUT / ".nojekyll").write_text("")
    a = [p for p in OUT.rglob("*") if p.is_file()]
    print(len(a), "ファイル", round(sum(p.stat().st_size for p in a) / 1e6), "MB、最大", round(max(p.stat().st_size for p in a) / 1048576, 1), "MiB")
