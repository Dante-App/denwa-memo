"""大きいデータを、公開する置き場所の上限(1ファイル25MiB)に合わせて分け、縮めて、SHA-256を付ける"""
import gzip, hashlib, json
from concurrent.futures import ProcessPoolExecutor
STEP = 24 * 1024 * 1024


def pack(a):
    src, i, off, out = a
    with open(src, "rb") as f:
        f.seek(off); r = f.read(STEP); b = gzip.compress(r, 6, mtime=0)
    n = f"{src.name}.{i:02d}.part"; (out / n).write_bytes(b)
    return {"f": n, "n": len(b), "u": len(r), "h": hashlib.sha256(b).hexdigest(), "r": hashlib.sha256(r).hexdigest()}


def pack_all(srcs, out):
    out.mkdir(parents=True, exist_ok=True); files = []
    with ProcessPoolExecutor() as ex:
        for p in srcs:
            s = p.stat().st_size; files.append({"name": p.name, "size": s, "parts": list(ex.map(pack, [(p, i, o, out) for i, o in enumerate(range(0, s, STEP))]))})
    # 版は元の中身だけで決める。圧縮の道具が変わっても、使う人が受け取り直さずに済む
    v = hashlib.sha256(json.dumps([[f["name"], [p["r"] for p in f["parts"]]] for f in files]).encode()).hexdigest()[:12]
    (out / "manifest.json").write_text(json.dumps({"version": v, "files": files}))
