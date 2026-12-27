"""音声認識モデルを層ごとに分け、使う層だけを読めるようにしてメモリーを減らす(計算と精度は元のまま)。
使い方: python3 split_model.py 元のモデル.onnx 出力フォルダー"""
import json, os, re, sys
import numpy as np, onnx
from onnx import helper, numpy_helper as nh

FRAMES = 600  # 1回に扱う長さの上限(80ミリ秒の600倍=48秒)
src, out = sys.argv[1:3]
os.makedirs(out, exist_ok=True)
m = onnx.load(src); g = m.graph
init = {t.name: t for t in g.initializer}
const = {n.output[0]: n for n in g.node if n.op_type == "Constant"}
make = {o: n for n in g.node for o in n.output}
nodes = [n for n in g.node if n.op_type != "Constant"]

# 位置の表を使う長さだけに切り詰める
pe = [n for n in const.values() if nh.to_array(n.attribute[0].t).shape == (1, 9999, 1024)]
assert len(pe) == 1
table = nh.to_array(pe[0].attribute[0].t)
pe[0].attribute[0].t.CopyFrom(nh.from_array(table[:, 5000 - FRAMES:4999 + FRAMES].copy()))
for name in ("/pos_enc/Constant_2_output_0", "/pos_enc/Constant_3_output_0"):
    v = nh.to_array(const[name].attribute[0].t); assert int(v) == 5000
    const[name].attribute[0].t.CopyFrom(nh.from_array(np.asarray(FRAMES, v.dtype)))

# 同じ計算が2度書かれている所を1つにまとめる
same, alias, uniq = {}, {}, []
for n in nodes:
    for i, x in enumerate(n.input): n.input[i] = alias.get(x, x)
    if n.op_type == "Unsqueeze":
        key = tuple(nh.to_array(const[x].attribute[0].t).tobytes() if x in const else x for x in n.input)
        if key in same: alias[n.output[0]] = same[key]; continue
        same[key] = n.output[0]
    uniq.append(n)
nodes = uniq

def layer(n):
    for s in (n.name, *n.output):
        k = re.search(r"/layers\.(\d+)/", s)
        if k: return int(k[1])
where = {id(n): layer(n) for n in nodes}
N = max(v for v in where.values() if v is not None) + 1
def back(names, stop=lambda n: False):
    seen, st = {}, list(names)
    while st:
        n = make.get(st.pop())
        if n is None or n.op_type == "Constant" or id(n) in seen or stop(n): continue
        seen[id(n)] = n; st += n.input
    return seen
# 複数の層が使う下ごしらえは、最初の部分に入れる
share = {i for n in nodes for i in n.input if where[id(n)] is not None and i in make and where.get(id(make[i])) not in (where[id(n)], where[id(n)] - 1)}
share |= {i for n in nodes if where[id(n)] for i in n.input if i in make and where.get(id(make[i])) == where[id(n)] - 1 and "norm_out" not in i}
share |= {n.output[0] for n in nodes if where[id(n)] == 0 and n.op_type == "Unsqueeze" and where.get(id(make.get(n.input[0]))) is None}
first = back(share)
seg = [[] for _ in range(N + 2)]
for n in nodes:
    k = where[id(n)]
    seg[0 if id(n) in first else k + 1 if k is not None else N + 1].append(n)
def order(k):  # 出口から順にたどり、どの層も同じ並びにする
    mine = {o: n for n in seg[k] for o in n.output}; done, r = set(), []
    def go(x):
        n = mine.get(x)
        if n is None or id(n) in done: return
        done.add(id(n))
        for i in n.input: go(i)
        r.append(n)
    go(next(n.output[0] for n in reversed(seg[k]) if "norm_out" in n.output[0])); assert len(r) == len(seg[k]), (k, len(r), len(seg[k])); return r
for k in range(1, N + 1): seg[k] = order(k)
home = {o: k for k, s in enumerate(seg) for n in s for o in n.output}
def outer(k):
    r = []
    for n in seg[k]:
        for i in n.input:
            if i and i not in r and i not in init and i not in const and home.get(i) != k: r.append(i)
    return r

def shape(k):  # 名前を出てくる順の番号に置き換えて、形を比べる
    num, r = {}, []
    f = lambda x: num.setdefault(x, len(num)) if x else -1
    for n in seg[k]:
        for a in n.attribute:
            if a.HasField("t"): a.t.name = ""
        r.append((n.op_type, tuple(map(f, n.input)), tuple(map(f, n.output)), [a.SerializeToString() for a in n.attribute]))
    return r, list(num)
base, names = shape(1); every = [names]
for k in range(2, N + 1):
    b, q = shape(k); assert b == base, (f"層{k - 1}の形が違います", len(b), len(base), next(((i, x[:3], y[:3], seg[1][i].name, seg[k][i].name) for i, (x, y) in enumerate(zip(base, b)) if x != y), 0)); every.append(q)
def raw(x): return nh.to_array(init[x] if x in init else const[x].attribute[0].t)
def isval(x): return x in init or x in const

last = [next(o for o in outer(k + 1) if home.get(o) == k) for k in range(1, N + 1)]
ctx = sorted({o for k in range(1, N + 2) for o in outer(k) if home.get(o) == 0})
keep, var = [], []  # 全層で同じ値は手順の中へ、違うものは入力へ
for i, x in enumerate(names):
    if not isval(x): continue
    a = raw(x); assert all(isval(q[i]) and raw(q[i]).shape == a.shape for q in every)
    (keep if all(np.array_equal(raw(q[i]), a) for q in every) else var).append(i)

T = {np.dtype("float32"): 1, np.dtype("uint8"): 2, np.dtype("int8"): 3, np.dtype("int64"): 7, np.dtype("bool"): 9}
vi = {v.name: v for v in onnx.shape_inference.infer_shapes(m).graph.value_info}
def info(name, dtype=None):
    if dtype is None: dtype = vi[name].type.tensor_type.elem_type
    return helper.make_tensor_value_info(name, dtype, None)
def save(k, inp, outp, file, skip=()):
    s = seg[k]; used = {i for n in s for i in n.input if i}
    ini = []
    for x in sorted(used):
        if isval(x) and x not in skip: ini.append(nh.from_array(raw(x), x))
    gg = helper.make_graph(s, file, inp, outp, ini)
    onnx.save(helper.make_model(gg, opset_imports=m.opset_import, ir_version=m.ir_version), os.path.join(out, file + ".onnx"))

weight = [names[i] for i in var]
save(0, list(g.input), [info(x) for x in ctx], "head")
in1 = outer(1)
save(1, [info(x) for x in in1] + [info(x, T[raw(x).dtype]) for x in weight], [info(last[0])], "layer", set(weight))
save(N + 1, [info(x) for x in outer(N + 1)], list(g.output), "tail")

# 重みは64バイト境界にそろえ、大きいもの・小さいものを層ごとに続けて置く
NAME = {1: "float32", 2: "uint8", 3: "int8", 7: "int64"}
plan = {"ctx": ctx, "out": last[0], "tail": outer(N + 1)[0], "logits": g.output[0].name, "layers": [], "weights": []}
off = 0; rel = []
for i in var:
    a = raw(names[i]); plan["weights"].append([names[i], NAME[T[a.dtype]], list(a.shape), off, a.nbytes]); off += -(-a.nbytes // 64) * 64
plan["stride"] = off
with open(os.path.join(out, "layers.bin"), "wb") as f:
    for k, q in enumerate(every):
        for (n, t, d, o, b), i in zip(plan["weights"], var):
            f.seek(k * off + o); f.write(raw(q[i]).tobytes())
        x = {names[q.index(e)]: ("" if k and e == last[k - 1] else e) for e in outer(k + 1)}
        if k == 0: x0 = next(a for a in in1 if a not in {names[every[1].index(e)] for e in outer(2) if e != last[0]}); x[x0] = x0
        plan["layers"].append(x)
    f.truncate(N * off)
json.dump(plan, open(os.path.join(out, "plan.json"), "w"))
print("層", N, "1層", round(off / 1e6, 1), "MB 入力へ", len(var), "手順の中", len(keep), {f: round(os.path.getsize(os.path.join(out, f)) / 1e6, 1) for f in sorted(os.listdir(out))})
