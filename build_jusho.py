"""posuto(日本郵便の郵便番号データ)から app/jusho.txt を作る。使い方: python build_jusho.py postaldata.db"""
import collections, json, math, re, sqlite3, sys, unicodedata
rows = [json.loads(d) for d, in sqlite3.connect(sys.argv[1]).execute("select data from postal_data order by code")]
city, pairs = collections.OrderedDict(), set()
isk = lambda s: re.fullmatch(r"[一-龥々]+", s or "")
for r in rows:
    k = (r["prefecture"], r["city"]); t = city.setdefault(k, collections.OrderedDict())
    names = [r["neighborhood"] or ""] 
    if re.search(r"[、〜~()（）「」]", names[0]): names = [re.split(r"[、〜~(（「]", names[0])[0]]
    for n in names: t.setdefault(n, []).append(r["postal_code"])
    for a, b in ((r["city"], r["city_kana"]), (r["neighborhood"], r["neighborhood_kana"])):
        if isk(a) and 1 <= len(a) <= 6 and re.fullmatch(r"[ァ-ヶー]+", b or "") and len(b) <= len(a) * 5: pairs.add((a, b))
# 漢字と読みの対応を、町名の読みがなから推定する
P = None
for it in range(6):
    C = collections.defaultdict(collections.Counter)
    for a, b in pairs:
        n, m = len(a), len(b); best = [[(-1e9, 0)] * (m + 1) for _ in range(n + 1)]; best[0][0] = (0, 0)
        for i in range(n):
            for j in range(i, m):
                s = best[i][j][0]
                if s < -1e8: continue
                for l in range(1, min(5, m - j - (n - i - 1)) + 1):
                    y = b[j:j + l]
                    if y[0] in "ャュョッーァィゥェォン": continue
                    q = s + (math.log(P[a[i]].get(y, 0) + 1e-4) if P else -abs(l - m / n))
                    if q > best[i + 1][j + l][0]: best[i + 1][j + l] = (q, l)
        if best[n][m][0] < -1e8: continue
        j = m
        for i in range(n, 0, -1):
            l = best[i][j][1]; C[a[i - 1]][b[j - l:j]] += 1; j -= l
    P = {k: {y: c / sum(v.values()) for y, c in v.items()} for k, v in C.items()}
flat = lambda y: unicodedata.normalize("NFC", "".join(c for c in unicodedata.normalize("NFD", y) if c != "\u3099")).replace("ッ", "ツ")
yomi = {k: sorted({flat(y) for y, p in v.items() if p >= .008 and C[k][y] >= 2}) for k, v in P.items()}
with open("app/jusho.txt", "w", encoding="utf-8", newline="\n") as f:
    f.write("#Y\t" + "\t".join(k + "".join("," + y for y in v) for k, v in sorted(yomi.items()) if v) + "\n")
    for (p, c), t in city.items():
        f.write(f"@{p}\t{c}\n")
        for n, z in t.items(): f.write(n + "\t" + ",".join(dict.fromkeys(z)) + "\n")
print(len(city), "市区町村", sum(map(len, city.values())), "町域", len(yomi), "漢字"); print({k: yomi.get(k) for k in "港江吹水日月北谷三茶"})
