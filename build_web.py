"""公開用フォルダー(public)を作る。使い方: python3 build_web.py モデルのフォルダー onnxruntime-webのdistフォルダー"""
import gzip, hashlib, json, os, re, shutil, sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
ROOT, MODEL, ORT, STEP = Path(__file__).resolve().parent, Path(sys.argv[1]), Path(sys.argv[2]), 24 * 1024 * 1024  # 1ファイル25MiBまでの置き場所に合わせる
OUT = ROOT / "public"


def pack(a):
    name, i, off, out = a
    with open(MODEL / name, "rb") as f:
        f.seek(off); r = f.read(STEP); b = gzip.compress(r, 6, mtime=0)
    n = f"{name}.{i:02d}.part"; (out / n).write_bytes(b)
    return {"f": n, "n": len(b), "u": len(r), "h": hashlib.sha256(b).hexdigest()}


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
    files, ex = [], ProcessPoolExecutor()
    for n in ("tokens.txt", "silero_vad.onnx", "head.onnx", "layer.onnx", "tail.onnx", "plan.json", "layers.bin"):
        s = (MODEL / n).stat().st_size
        files.append({"name": n, "size": s, "parts": list(ex.map(pack, [(n, i, o, OUT / "app/model") for i, o in enumerate(range(0, s, STEP))]))})
    v = hashlib.sha256(json.dumps(files).encode()).hexdigest()[:12]
    (OUT / "app/model/manifest.json").write_text(json.dumps({"version": v, "files": files}))
    # 部品を保存する入れ物の名前を中身に合わせ、更新が必ず届くようにする
    d = hashlib.sha256(b"".join(p.read_bytes() for p in sorted((OUT / "app").glob("*.*")))).hexdigest()[:10]
    p = OUT / "app/sw.js"; p.write_text(p.read_text("utf-8").replace("denwa-app-1", "denwa-app-" + d), "utf-8")
    (OUT / "_headers").write_text("/app/*\n  Cross-Origin-Opener-Policy: same-origin\n  Cross-Origin-Embedder-Policy: require-corp\n  X-Content-Type-Options: nosniff\n  Content-Security-Policy: default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'; connect-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; base-uri 'none'; form-action 'none'\n")
    (OUT / ".nojekyll").write_text("")
    a = [p for p in OUT.rglob("*") if p.is_file()]
    print(len(a), "ファイル", round(sum(p.stat().st_size for p in a) / 1e6), "MB、最大", round(max(p.stat().st_size for p in a) / 1048576, 1), "MiB")
