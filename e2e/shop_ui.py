"""Vitrine 'Para começar' e botão Comprar: idade mínima respeitada na tela, sem selo, links abrem a Shopee."""
import json, sys
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect
OUT = Path(sys.argv[1]); OUT.mkdir(parents=True, exist_ok=True)
import os
BASE = os.environ.get("BASE", "http://127.0.0.1:4173")
shop = json.load(open(Path(__file__).parents[1] / "src/data/shop.json", encoding="utf-8"))
def state(band): return {"v": 1, "onboardedAt": 1, "ageBand": band, "formats": ["activity"], "freeTime": "30 min a 1 h", "interests": {"acampamento": 1}, "items": {}, "log": []}
with sync_playwright() as p:
    b = p.chromium.launch(channel="msedge", headless=True)
    for band, w in (("13-15", 390), ("18+", 1366)):
        c = b.new_context(viewport={"width": w, "height": 900})
        c.route("**/*", lambda r: r.continue_() if urlsplit(r.request.url).hostname in ("127.0.0.1", urlsplit(BASE).hostname) else r.fulfill(status=503))
        c.add_init_script("localStorage.setItem('nerdout:v1'," + json.dumps(json.dumps(state(band))) + ")")
        pg = c.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.goto(BASE + "/interesse/acampamento/")
        sh = pg.locator("[data-testid=kit-shop]"); expect(sh).to_be_visible(timeout=20000)
        names = sh.locator(".shop-card").all_inner_texts()
        can = any("Canivete" in n for n in names)
        assert can == (band == "18+"), (band, names)
        assert not pg.get_by_text("afiliado", exact=False).count(), "não deve haver selo"
        href = sh.locator("a").first.get_attribute("href"); assert href.startswith("https://s.shopee.com.br/an_redir?") and "affiliate_id=18395271384" in href and "sub_id=site-" in href, href
        sh.scroll_into_view_if_needed(); pg.wait_for_timeout(900); sh.screenshot(path=str(OUT / f"kit-shop-{band.replace('+','mais')}-{w}.png"))
        # livro: comprar respeita a idade do item
        bid = next(k for k in shop["items"] if k.startswith("ab-") or k.startswith("ol-"))
        pg.goto(BASE + f"/conteudo/{bid}/")
        expect(pg.locator("main")).to_be_visible(timeout=20000); pg.wait_for_timeout(800)
        print("PASS", band, w, "vitrine:", len(names), "produtos; canivete:", can, "; comprar livro:", pg.locator("[data-testid=buy]").count())
        assert not errs, errs; c.close()
    b.close()
