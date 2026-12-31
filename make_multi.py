"""外国語の会話で使うデータを作る。使い方: python3 make_multi.py 作業フォルダー 出力フォルダー(公開する data/model) silero_vad.onnx
音声認識: SenseVoiceSmall(FunASR Model License 1.1)。翻訳: Mozilla Firefox Translations(MPL-2.0)
翻訳モデルは、語彙表(int8)を1つだけ持ち、残りの計算を ONNX にする。元の部品より使うメモリーがずっと小さくなる"""
import gzip, hashlib, json, struct, sys, tarfile, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np, onnx
from onnx import TensorProto as P, helper as H, numpy_helper as N
from pack import pack_all

HERE = Path(__file__).resolve().parent
SRC = json.loads((HERE / "multi_sources.json").read_text("utf-8"))  # アドレスとSHA-256


def get(u, h, to):
    if not (to.exists() and hashlib.sha256(to.read_bytes()).hexdigest() == h):
        b = urllib.request.urlopen(u, timeout=120).read()
        if hashlib.sha256(b).hexdigest() != h: sys.exit("中身が違います: " + u)
        to.write_bytes(b)
    return to


def marian(b):  # Marian のモデルを {名前: (型, 形, 中身)} に読む
    n, = struct.unpack_from("<Q", b, 8); h = [struct.unpack_from("<4Q", b, 16 + 32 * i) for i in range(n)]; o = 16 + 32 * n; names, shapes, D = [], [], {}
    for x in h: names.append(b[o:o + x[0]].rstrip(b"\0").decode()); o += x[0]
    for x in h: shapes.append(struct.unpack_from(f"<{x[2]}i", b, o)); o += 4 * x[2]
    o += 8 + struct.unpack_from("<Q", b, o)[0]
    for nm, x, s in zip(names, h, shapes): D[nm] = (x[1], s, b[o:o + x[3]]); o += x[3]
    return D


class Graph:
    def __init__(s, D): s.D, s.n, s.i, s.k = D, [], {}, 0
    def const(s, name, a): s.i.setdefault(name, N.from_array(np.asarray(a), name)); return name
    def op(s, t, *a, out=None, **k): s.k += 1; o = out or f"t{s.k}"; s.n.append(H.make_node(t, list(a), [o], **k)); return o
    def f(s, name): t, sh, d = s.D[name]; assert t == 0x404; return s.const(name, np.frombuffer(d, "<f4", int(np.prod(sh))).reshape(-1))
    def quant(s, x):  # 同じ入力は1回だけ量子化する
        if ("q", x) not in s.__dict__.setdefault("c", {}):
            s.k += 1; o = [f"q{s.k}", f"qs{s.k}", f"qz{s.k}"]; s.n.append(H.make_node("DynamicQuantizeLinear", [x], o)); s.c["q", x] = o
        return s.c["q", x]
    def mul(s, x, w, b=None):  # x·W+b。W は int8 で、転置して入っている
        t, sh, d = s.D[w]; assert t == 0x4101; c = int(np.prod(sh)); q = struct.unpack_from("<f", d, c)[0]
        s.const(w, np.ascontiguousarray(np.frombuffer(d, "i1", c).reshape(sh[::-1]).T)); a = s.quant(x)
        y = s.op("Mul", s.op("Cast", s.op("MatMulInteger", a[0], w, a[2]), to=P.FLOAT), s.op("Mul", a[1], s.const(w + "_s", np.float32(1 / q))))
        return s.op("Add", y, s.f(b)) if b else y
    def ln(s, x, p): return s.op("LayerNormalization", x, s.f(p + "_ln_scale"), s.f(p + "_ln_bias"), axis=-1, epsilon=1e-6)
    def heads(s, x): return s.op("Transpose", s.op("Reshape", x, s.const("sp", np.int64([0, 8, 48]))), perm=[1, 0, 2])
    def kv(s, p, c): return [s.heads(s.mul(c, f"{p}_W{q}", f"{p}_b{q}")) for q in "kv"]
    def att(s, p, x, k, v):
        z = s.op("MatMul", s.heads(s.mul(x, p + "_Wq", p + "_bq")), s.op("Transpose", k, perm=[0, 2, 1]))
        o = s.op("MatMul", s.op("Softmax", s.op("Mul", z, s.const("sc", np.float32(48 ** -.5))), axis=-1), v)
        o = s.op("Reshape", s.op("Transpose", o, perm=[1, 0, 2]), s.const("jn", np.int64([0, 384])))
        return s.ln(s.op("Add", s.mul(o, p + "_Wo", p + "_bo"), x), p + "_Wo")
    def ffn(s, p, x): return s.ln(s.op("Add", s.mul(s.op("Relu", s.mul(x, p + "_W1", p + "_b1")), p + "_W2", p + "_b2"), x), p + "_ffn")
    def save(s, i, o, to):
        v = lambda L: [H.make_tensor_value_info(n, P.FLOAT, d) for n, d in L]
        m = H.make_model(H.make_graph(s.n, "g", v(i), v(o), list(s.i.values())), opset_imports=[H.make_opsetid("", 17)], ir_version=8); onnx.checker.check_model(m); to.write_bytes(m.SerializeToString())


def proto(b):  # sentencepiece の語彙(protobuf)から必要な所だけ読む
    def var(i):
        r = s = 0
        while True:
            c = b[i]; i += 1; r |= (c & 127) << s; s += 7
            if c < 128: return r, i
    i, out = 0, []
    while i < len(b):
        k, i = var(i); w = k & 7
        if w == 2: n, i = var(i); out.append((k >> 3, b[i:i + n])); i += n
        elif w == 0: n, i = var(i); out.append((k >> 3, n))
        elif w == 5: out.append((k >> 3, struct.unpack_from("<f", b, i)[0])); i += 4
        else: raise ValueError(w)
    return out


def vocab(b):
    L = []
    for k, v in proto(b):
        if k == 1: d = dict(proto(v)); L.append([d[1].decode(), round(d.get(2, 0.0), 4), d.get(3, 1)])
    return L


def pair(k, files, out):
    D = marian(gzip.decompress(files["model"])); cfg = D["special:model.yml"][2].decode()
    for x in ("dec-depth: 4", "enc-depth: 6", "dim-emb: 384", "transformer-heads: 8", "dec-cell: ssru", "transformer-postprocess: dan"): assert x in cfg, (k, x)
    g = Graph(D); x = "x"
    for l in range(1, 7): p = f"encoder_l{l}_"; x = g.ffn(p + "ffn", g.att(p + "self", x, *g.kv(p + "self", x)))
    kv = [g.kv(f"decoder_l{l}_context", x) for l in range(1, 5)]; ax = g.const("ax", np.int64([0]))
    for i, n in enumerate("kv"): g.op("Concat", *[g.op("Unsqueeze", y[i], ax) for y in kv], axis=0, out=n)
    g.save([("x", ["T", 384])], [(n, [4, 8, "T", 48]) for n in "kv"], out / f"{k}.enc.onnx")
    g = Graph(D); y = "y"; cs = []
    for l in range(4):
        p = f"decoder_l{l + 1}_"; at = lambda n: g.op("Gather", n, g.const(f"i{l}", np.int64(l)), axis=0)
        c = g.op("Gather", "c", g.const(f"j{l}", np.int64([l])), axis=0); f = g.op("Sigmoid", g.mul(y, p + "rnn_Wf", p + "rnn_bf"))
        c = g.op("Add", g.op("Mul", f, c), g.op("Mul", g.op("Sub", g.const("one", np.float32(1)), f), g.mul(y, p + "rnn_W"))); cs.append(c)
        y = g.ln(g.op("Add", g.op("Relu", c), y), p + "rnn_ffn"); y = g.ffn(p + "ffn", g.att(p + "context", y, at("k"), at("v")))
    g.op("Concat", *cs, axis=0, out="c2"); g.op("Identity", y, out="h")
    g.save([("y", [1, 384]), ("c", [4, 384])] + [(n, [4, 8, "T", 48]) for n in "kv"], [("h", [1, 384]), ("c2", [4, 384])], out / f"{k}.dec.onnx")
    # 語彙表・かたより・候補表・語彙を1つのファイルにまとめる
    one = "Wemb" in D; E = [D["Wemb"]] if one else [D["encoder_Wemb"], D["decoder_Wemb"]]; V = [vocab(gzip.decompress(files[n])) for n in (["vocab"] if one else ["srcVocab", "trgVocab"])]
    s = gzip.decompress(files["lexicalShortlist"]); _, _, first, _, wo, sl = struct.unpack_from("<6Q", s); assert len(s) == 48 + 8 * wo + 4 * sl
    parts = [("off", np.frombuffer(s, "<u8", wo, 48).astype("<u4").tobytes()), ("list", s[48 + 8 * wo:]), ("bias", D["decoder_ff_logit_out_b"][2][:4 * E[-1][1][0]])]
    head = {"first": first, "vocab": V, "scale": [], "parts": {}}
    for i, (_, sh, d) in enumerate(E): c = sh[0] * sh[1]; head["scale"].append(1 / struct.unpack_from("<f", d, c)[0]); parts.append((f"emb{i}", d[:c]))
    at, body = 0, b""
    for n, b in parts: b += b"\0" * (-len(b) % 4); head["parts"][n] = [at, len(b)]; at += len(b); body += b
    j = json.dumps(head, ensure_ascii=False, separators=(",", ":")).encode(); j += b" " * (-len(j) % 4)
    (out / f"{k}.voc.bin").write_bytes(struct.pack("<I", len(j)) + j + body)


def speech(b, tok, out):
    """音声認識も1層ずつ読めるように分ける。同じ形の69層は、重みだけを入れ替えて使い回す"""
    m = onnx.load_from_string(b); g = m.graph; I = {t.name: t for t in g.initializer}; B = {n.name: n for n in g.node}
    val = lambda n: N.to_array(I[n]) if n in I else N.to_array(next(c for c in g.node if c.output[0] == n).attribute[0].t)
    names = [f"encoders.{i}" for i in range(49)] + [f"tp_encoders.{i}" for i in range(20)]; W = []
    eps = float(val(B["/encoder/encoders.0/norm1/Add"].input[1]))
    for k, n in enumerate(names):
        p, q = f"/encoder/{n}/", f"encoder.{n}."; d = {}
        nm = lambda x, y: d.update({y + "s": val(B[x + "Mul"].input[1]), y + "b": val(B[x + "Add_1"].input[1])})
        nm(p + "norm1/", "n1"); nm(p + "norm2/", "n2")
        if k == 49: nm("/encoder/after_norm/", "n0"); d["on"] = np.float32([1])  # 途中に1回だけ入る正規化
        else: d.update(n0s=np.zeros(512, "f4"), n0b=np.zeros(512, "f4"), on=np.float32([0]))
        for a, z in (("self_attn/linear_q_k_v", "a"), ("self_attn/linear_out", "o"), ("feed_forward/w_1", "f"), ("feed_forward/w_2", "g")):
            u = B[p + a + "/MatMul_quant"]; d[z + "w"] = val(u.input[1]); d[z + "z"] = val(u.input[3]).reshape(()); d[z + "s"] = val(B[p + a + "/MatMul_quant_scales_mul"].input[1]).reshape(()); d[z + "b"] = val(q + a.replace("/", ".") + ".bias")
        d["c"] = val(q + "self_attn.fsmn_block.weight"); W.append(d)
    at, spec = 0, []
    for n, a in W[0].items(): spec.append([n, a.dtype.name, list(a.shape), at, a.nbytes]); at += -(-a.nbytes // 16) * 16
    stride = -(-at // 4096) * 4096
    with open(out / "layers.bin", "wb") as f:
        for d in W:
            buf = bytearray(stride)
            for n, t, sh, o, l in spec: assert d[n].dtype.name == t and list(d[n].shape) == sh, n; buf[o:o + l] = np.ascontiguousarray(d[n]).tobytes()
            f.write(buf)
    G = Graph({}); op, c = G.op, G.const
    def mul(x, z): a = G.quant(x); return op("Add", op("Mul", op("Cast", op("MatMulInteger", a[0], z + "w", a[2], z + "z"), to=P.FLOAT), op("Mul", a[1], z + "s")), z + "b")
    ln = lambda x, n: op("LayerNormalization", x, n + "s", n + "b", axis=-1, epsilon=eps)
    one, ax = c("one", np.float32(1)), c("ax", np.int64([0])); x = op("Add", op("Mul", ln("x", "n0"), "on"), op("Mul", "x", op("Sub", one, "on")))
    G.k += 1; qkv = [f"{a}{G.k}" for a in "qkv"]; G.n.append(H.make_node("Split", [mul(ln(x, "n1"), "a")], qkv, axis=-1)); q, k, v = qkv
    hd = lambda y, perm: op("Transpose", op("Reshape", y, c("sp", np.int64([1, -1, 4, 128]))), perm=perm)
    fs = op("Add", op("Transpose", op("Conv", op("Transpose", v, perm=[0, 2, 1]), "c", group=512, kernel_shape=[11], pads=[5, 5]), perm=[0, 2, 1]), v)
    z = op("Softmax", op("MatMul", op("Mul", hd(q, [0, 2, 1, 3]), c("sc", np.float32(128 ** -.5))), hd(k, [0, 2, 3, 1])), axis=-1)
    x = op("Add", x, op("Add", mul(op("Reshape", op("Transpose", op("MatMul", z, hd(v, [0, 2, 1, 3])), perm=[0, 2, 1, 3]), c("jn", np.int64([1, -1, 512]))), "o"), fs))
    op("Add", x, mul(op("Relu", mul(ln(x, "n2"), "f")), "g"), out="y")
    T = {"float32": P.FLOAT, "int8": P.INT8, "uint8": P.UINT8}; io = [H.make_tensor_value_info("x", P.FLOAT, [1, "T", 512])] + [H.make_tensor_value_info(n, T[t], sh) for n, t, sh, *_ in spec]
    L = H.make_model(H.make_graph(G.n, "g", io, [H.make_tensor_value_info("y", P.FLOAT, [1, "T", 512])], list(G.i.values())), opset_imports=[H.make_opsetid("", 17)], ir_version=8); onnx.checker.check_model(L); (out / "layer.onnx").write_bytes(L.SerializeToString())
    ex = onnx.utils.Extractor(m); a, z = B["/encoder/encoders.0/norm1/Cast"].input[0], B["/encoder/tp_encoders.19/Add_1"].output[0]
    if a not in {v.name for v in ex.graph.value_info}: ex.vimap.update({n: H.make_tensor_value_info(n, P.FLOAT, [1, "T", 512]) for n in (a, z)})
    onnx.save(ex.extract_model([i.name for i in g.input], [a]), out / "head.onnx"); onnx.save(ex.extract_model([z], ["logits"]), out / "tail.onnx")
    meta = {p.key: p.value for p in m.metadata_props}; fl = lambda k: [float(v) for v in meta[k].split(",") if v]
    (out / "plan.json").write_text(json.dumps({"stride": stride, "layers": [{"x": a if k == 0 else None} for k in range(69)], "weights": spec, "out": "y", "tail": z, "logits": "logits", "mean": fl("neg_mean"), "vari": fl("inv_stddev")}, separators=(",", ":")))
    (out / "tokens.txt").write_bytes(tok)


def main():
    work, dst = Path(sys.argv[1]), Path(sys.argv[2]); out = work / "out"; work.mkdir(parents=True, exist_ok=True); out.mkdir(parents=True, exist_ok=True)
    jobs = [(k, n, *v) for k, d in SRC["pairs"].items() for n, v in d.items()]
    with ThreadPoolExecutor(6) as ex: F = dict(zip([(k, n) for k, n, *_ in jobs], ex.map(lambda j: get(j[2], j[3], work / f"{j[0]}.{j[1]}.gz").read_bytes(), jobs)))
    for k, d in SRC["pairs"].items(): pair(k, {n: F[k, n] for n in d}, out)
    t = get(*SRC["speech"][:2], work / "speech.tar.bz2"); S = {}
    with tarfile.open(t) as z:
        for m in z:
            n = m.name.split("/")[-1]
            if m.isfile() and n in SRC["speech"][2]: S[n] = z.extractfile(m).read(); assert hashlib.sha256(S[n]).hexdigest() == SRC["speech"][2][n], n
    speech(S["model.int8.onnx"], S["tokens.txt"], out)
    vad = out / "silero_vad.onnx"; vad.write_bytes(Path(sys.argv[3]).read_bytes())
    pack_all([out / n for n in ("tokens.txt", "silero_vad.onnx", "head.onnx", "layer.onnx", "tail.onnx", "plan.json", "layers.bin")], dst / "speech")
    for g in ("ja", "zh", "ko"):  # 日本語と英語の組は、どの言葉でも使う
        pack_all([out / f"{a}-{b}.{x}" for a, b in ((g, "en"), ("en", g)) for x in ("voc.bin", "enc.onnx", "dec.onnx")], dst / g)
    for d in ("speech", "ja", "zh", "ko"): print(d, round(sum(p.stat().st_size for p in (dst / d).iterdir()) / 1e6), "MB")


if __name__ == "__main__": main()
