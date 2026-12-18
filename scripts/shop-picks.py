# -*- coding: utf-8 -*-
"""Caça de anúncios específicos no Feed de produto da Shopee (Afiliados → Criativo → Feed de produto).
Para cada produto da vitrine, livro, jogo de tabuleiro, videogame (só mídia física) e material de atividade,
procura no feed um anúncio que bata com o produto, de loja/nota boa e preço dentro da faixa. Gera
src/data/shop-picks.json: chave -> "shopid/itemid" (o link de afiliado é montado em src/lib/shop.ts).
Sem anúncio confiável, o app continua usando a busca com afiliado. Relatório: ../curadoria/shop-picks-relatorio.txt
Uso: uv run --with pandas python scripts/shop-picks.py  (feeds em Documents/NerdOut-private/shopee-feed/*.csv)"""
import json, math, re, unicodedata
from collections import defaultdict
from pathlib import Path
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
FEED = Path("C:/Users/User/Documents/NerdOut-private/shopee-feed")
SHOP = json.loads((ROOT / "src/data/shop.json").read_text(encoding="utf-8"))
CAT = json.loads((ROOT / "src/data/catalog.json").read_text(encoding="utf-8"))
ITEMS = {i["id"]: i for i in CAT["items"]}

def norm(s): return unicodedata.normalize("NFD", str(s or "").lower()).encode("ascii", "ignore").decode()
def stem(w): return w[:-1] if len(w) > 3 and w.endswith("s") else w
STOP = set("de da do das dos e a o as os para com sem em um uma no na nos nas por ao the of and an kit livro jogo tabuleiro edicao volume vol".split())
def toks(s): return [stem(w) for w in re.findall(r"[a-z0-9]+", norm(s)) if (len(w) > 2 or w.isdigit()) and w not in STOP]

frames = []
for f in sorted(FEED.glob("*.csv")):
    d = pd.read_csv(f, encoding="utf-8-sig", low_memory=False, usecols=lambda c: c in {"title", "item_rating", "shop_rating", "like", "sale_price", "shop_name", "product_link", "global_category1", "global_category2", "condition", "description"})
    frames.append(d)
df = pd.concat(frames, ignore_index=True).drop_duplicates("product_link")
df = df[df["global_category1"] != "Spare Parts and Accessories for Vehicles"]
df = df[(df.get("condition", "New").fillna("New") == "New")]
for c, v in (("shop_rating", 0), ("like", 0), ("item_rating", 0), ("sale_price", 0)): df[c] = pd.to_numeric(df.get(c, v), errors="coerce").fillna(v)
df["shop_name"] = df.get("shop_name", "").fillna("")
df = df[df["item_rating"] >= 4.5].reset_index(drop=True)
TT = [set(toks(t)) for t in df["title"]]
DESC = [norm(str(x))[:600] for x in df["description"].fillna("")]
IDX = defaultdict(set)
for n, ts in enumerate(TT):
    for t in ts: IDX[t].add(n)
print("anúncios utilizáveis (nota ≥ 4,5, novos, sem autopeças):", len(df))

BAD = re.compile(r"\b(capa para|capinha|pelicula|adesivo|sticker|chaveiro|miniatura de|replica|usado|seminovo|digital|ebook|e-book|pdf|codigo|key|steam key|conta|gift card|cartao presente|pirata|compativel|generico|paralelo)\b")

def score(n):
    r = df.iloc[n]
    return r["item_rating"] * 2 + math.log1p(r["like"]) + (1.5 if "oficial" in norm(r["shop_name"]) else 0) + (r["shop_rating"] - 4.5 if r["shop_rating"] else 0)

def candidates(req):
    if not req: return []
    sets = [IDX.get(t, set()) for t in req]
    return list(set.intersection(*sets)) if all(sets) else []

def price_ok(n, rng):
    m = re.findall(r"\d+", rng or "")
    if len(m) < 1: return True
    lo, hi = float(m[0]), float(m[-1])
    p = df.iloc[n]["sale_price"]
    return 0.5 * lo <= p <= 2.0 * hi

def head_ok(n, head):
    """a palavra principal do produto precisa estar entre as 3 primeiras palavras significativas do anúncio"""
    t = [w for w in (stem(x) for x in re.findall(r"[a-z0-9]+", norm(df.iloc[n]["title"]))) if (len(w) > 2) and w not in STOP and not w.isdigit()]
    return all(h in t[:4] for h in head) if isinstance(head, list) else head in t[:3]

def kind_ok(n, q):
    qn, cat, tit = norm(q), cat1(n), norm(df.iloc[n]["title"])
    if re.search(r"\blivro\b", qn): return cat == "Books & Magazines"
    if cat == "Books & Magazines": return False
    if re.search(r"\bjogo\b", qn): return bool(re.search(r"\b(jogo|tabuleiro|cartas|board)\b", tit)) and cat in {"Hobbies & Collections", "Mom & Baby", "Toys", "Home & Living", "Sports & Outdoors"}
    return True

def pick(req, extra=lambda n: True, head=None):
    c = [n for n in candidates(req) if (head is None or head_ok(n, head)) and extra(n) and not BAD.search(norm(df.iloc[n]["title"])) and (not df.iloc[n]["shop_rating"] or df.iloc[n]["shop_rating"] >= 4.6)]
    return max(c, key=score) if c else None

def ref(n):
    m = re.search(r"/product/(\d+)/(\d+)", df.iloc[n]["product_link"])
    return f"{m.group(1)}/{m.group(2)}" if m else None

picks, rep = {}, []
cat1 = lambda n: df.iloc[n]["global_category1"]
# 1) produtos da vitrine: todos os termos da busca no título + preço na faixa
for slug, prods in SHOP["kits"].items():
    for p in prods:
        req = toks(p["q"])
        if not req: continue
        n = pick(req, lambda n, p=p: price_ok(n, p["p"]) and kind_ok(n, p["q"]), head=req[:2])
        if n is not None and (r := ref(n)): picks[p["k"]] = r; rep.append(f"PROD {p['k']} | {p['q']} => {df.iloc[n]['title'][:90]} | R$ {df.iloc[n]['sale_price']:.0f} | ★{df.iloc[n]['item_rating']}")
# 2) livros e jogos de tabuleiro do catálogo
for iid in SHOP["items"]:
    it = ITEMS.get(iid)
    if not it: continue
    title_t = toks(re.sub(r"\(.*?\)|:.*$", "", it["title"]))
    if it["kind"] == "book":
        sur = toks((it.get("creator") or "").split(",")[0])[-1:] if it.get("creator") else []
        def ok(n, sur=sur, title_t=title_t):
            if cat1(n) != "Books & Magazines": return False
            if len(title_t) < 3 and sur and sur[0] not in TT[n] and sur[0] not in DESC[n]: return False
            return not re.search(r"\b(box|colecao|kit)\b", norm(df.iloc[n]["title"])) or re.search(r"\b(box|colecao)\b", norm(it["title"]))
        n = pick(title_t, ok, head=title_t[0] if title_t else None)
    else:
        n = pick(title_t, head=title_t[0] if title_t else None, extra=lambda n: cat1(n) in {"Hobbies & Collections", "Mom & Baby", "Toys", "Baby & Kids Fashion", "Home & Living"} and re.search(r"\b(jogo|tabuleiro|board|game|cartas)\b", norm(df.iloc[n]["title"])))
    if n is not None and len(title_t) and (r := ref(n)):
        picks[iid] = r; rep.append(f"ITEM {iid} | {it['title']} => {df.iloc[n]['title'][:90]} | R$ {df.iloc[n]['sale_price']:.0f}")
# 3) videogames: só mídia física em Games & Consoles, com plataforma no título
ROMAN = {"ii": "2", "iii": "3", "iv": "4", "v": "5", "vi": "6"}
def nums(s):
    return {ROMAN.get(w, w) for w in re.findall(r"[a-z0-9]+", norm(s)) if w.isdigit() and len(w) < 3 or w in ROMAN}
VG = [i for i in CAT["items"] if i["kind"] == "game" and i.get("format") == "Videogame"]
vg_new = {}
for it in VG:
    t = toks(re.sub(r"\(.*?\)", "", it["title"]))
    n = pick(t, head=t[0] if t else None, extra=lambda n, it=it: nums(df.iloc[n]["title"]) == nums(re.sub(r"\(.*?\)", "", it["title"])) and cat1(n) == "Gaming & Consoles" and re.search(r"\b(ps4|ps5|playstation|xbox|switch|nintendo)\b", norm(df.iloc[n]["title"])) and not re.search(r"\b(controle|headset|suporte|capa|skin)\b", norm(df.iloc[n]["title"])))
    if n is not None and t and (r := ref(n)):
        picks[it["id"]] = r; vg_new[it["id"]] = {"q": it["title"] + " mídia física", "s": it["interests"][0]}
        rep.append(f"VG {it['id']} | {it['title']} => {df.iloc[n]['title'][:90]}")
# 4) materiais das atividades com custo (o que não for genérico); chave act:<id>:<n>
for aid, mats in ({} if True else SHOP.get("acts", {})).items():  # materiais: só busca com afiliado (feed deu escolhas ruins)
    for k, m in enumerate(mats):
        mq = toks(m["q"])
        n = pick(mq, lambda n: cat1(n) not in {"Books & Magazines", "Women Clothes", "Men Clothes", "Beauty"}, head=mq[0] if mq else None)
        if n is not None and (r := ref(n)): picks[f"{aid}:{k}"] = r; rep.append(f"MAT {aid}:{k} | {m['q']} => {df.iloc[n]['title'][:90]} | R$ {df.iloc[n]['sale_price']:.0f}")

# revisão manual: anúncios errados/inadequados ficam na busca com afiliado (scripts/shop-picks-rejeitados.json)
REJ = set(json.loads((ROOT / "scripts/shop-picks-rejeitados.json").read_text(encoding="utf-8")))
picks = {k: v for k, v in picks.items() if k not in REJ}
vg_new = {k: v for k, v in vg_new.items() if k in picks}  # videogame só com anúncio de mídia física revisado
rep = [r for r in rep if r.split(" | ")[0].split()[1] not in REJ]
(ROOT / "src/data/shop-picks.json").write_text(json.dumps(picks, ensure_ascii=False, indent=0, sort_keys=True) + "\n", encoding="utf-8")
(ROOT / "src/data/shop-videogames.json").write_text(json.dumps(vg_new, ensure_ascii=False, indent=0, sort_keys=True) + "\n", encoding="utf-8")
(ROOT.parent / "curadoria/shop-picks-relatorio.txt").write_text("\n".join(rep), encoding="utf-8")
cnt = defaultdict(int)
for r in rep: cnt[r.split()[0]] += 1
print("anúncios específicos:", len(picks), dict(cnt))
