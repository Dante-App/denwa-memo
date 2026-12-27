"""音声認識のデータを1回だけダウンロードする。終わればネット接続は不要。"""
import hashlib, os, shutil, sys, tarfile, urllib.request
BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(BASE)
URL = "https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/"
PACK = "sherpa-onnx-nemo-parakeet-tdt_ctc-0.6b-ja-35000-int8"
FILES = {"model.int8.onnx": "ad70db6a3d5d5230e1df68eb39fd99e95c137748f50a74a5cfafd85f27b29c59", "model.int8.weights": "36429f0c57f3db246a5eadb4684aa4bf3bda0a3cb8779e467e677cbc62703412", "tokens.txt": "732f64c53909f2620c713f4106b487d92e6f54a6915b3cd3d1dbd32f9f4f392a", "silero_vad.onnx": "9e2449e1087496d8d4caba907f23e0bd3f78d91fa552479bb9c23ac09cbb1fd6"}


def sha(p):
    h = hashlib.sha256()
    with open(p, "rb") as f:
        while b := f.read(1 << 20): h.update(b)
    return h.hexdigest()


def good(n): return os.path.exists("model/" + n) and sha("model/" + n) == FILES[n]


def get(name, to):
    with urllib.request.urlopen(URL + name, timeout=60) as r, open(to, "wb") as f:
        total, done, shown = int(r.headers.get("Content-Length") or 0), 0, -1
        while b := r.read(1 << 20):
            f.write(b); done += len(b)
            p = done * 100 // total if total else 0
            if p // 5 != shown: shown = p // 5; print(f"  {p}%", end=" ", flush=True)
    print()


def main():
    try: sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception: pass
    os.makedirs("model", exist_ok=True)
    if all(good(n) for n in FILES): print("準備はすでに終わっています。denwa-memo.bat を開いてください。"); return
    if shutil.disk_usage(".").free < 2_000_000_000: sys.exit("空き容量が足りません。2GB以上空けてください。")
    try:
        if not good("silero_vad.onnx"): get("silero_vad.onnx", "model/silero_vad.onnx")
        if not all(good(n) for n in FILES if n != "silero_vad.onnx"):
            print("音声認識のデータをダウンロードします(約490MB)。"); get(PACK + ".tar.bz2", "model/pack.tmp")
            print("展開しています。数分かかることがあります。", flush=True)
            with tarfile.open("model/pack.tmp", "r:bz2") as t:
                for m in t:
                    n = os.path.basename(m.name)
                    if m.isfile() and n in FILES:
                        with t.extractfile(m) as s, open("model/" + n, "wb") as d: shutil.copyfileobj(s, d, 1 << 20)
            os.remove("model/pack.tmp")
    except Exception as e:
        sys.exit(f"ダウンロードできませんでした。会社のネットワークが github.com を止めている可能性があります。\n詳細: {e}")
    bad = [n for n in FILES if not good(n)]
    if bad: sys.exit("ファイルが壊れています。もう一度実行してください: " + ", ".join(bad))
    print("準備が終わりました。次からは denwa-memo.bat を開くだけで使えます。")


main()
