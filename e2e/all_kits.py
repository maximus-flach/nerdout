"""Todas as páginas de kit: capa visível e carregada, todas as imagens locais decodificadas, sem erro JS, sem rolagem lateral.
Uso: python e2e/all_kits.py [saida]  (servidor estático em 127.0.0.1:4173 a partir de out/)"""
import json, sys
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
OUT = Path(sys.argv[1] if len(sys.argv) > 1 else ROOT / "e2e-out/all-kits"); OUT.mkdir(parents=True, exist_ok=True)
slugs = [i["slug"] for i in json.loads((ROOT / "src/data/catalog.json").read_text(encoding="utf-8"))["interests"]]
STATE = {"v": 1, "onboardedAt": 1, "ageBand": "18+", "formats": ["activity"], "freeTime": "30 min a 1 h", "interests": {}, "items": {}, "log": []}
fails = []
with sync_playwright() as p:
    b = p.chromium.launch(channel="msedge", headless=True)
    for w in (390, 1366):
        c = b.new_context(viewport={"width": w, "height": 900})
        c.route("**/*", lambda r: r.continue_() if urlsplit(r.request.url).hostname == "127.0.0.1" else r.fulfill(status=503))
        c.add_init_script("localStorage.setItem('nerdout:v1'," + json.dumps(json.dumps(STATE)) + ")")
        pg = c.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
        for n, s in enumerate(slugs):
            errs.clear()
            try:
                pg.goto(f"http://127.0.0.1:4173/interesse/{s}/", wait_until="load")
                hero = pg.locator(".kit-hero-photo img")
                expect(hero).to_be_visible(timeout=15000)
                pg.evaluate("window.scrollTo(0, document.body.scrollHeight)"); pg.wait_for_timeout(250); pg.evaluate("window.scrollTo(0,0)")
                pg.wait_for_function("""() => [...document.images].filter(i => i.currentSrc && new URL(i.currentSrc).hostname === '127.0.0.1' && i.loading !== 'lazy')
                                      .every(i => i.complete)""", timeout=15000)
                bad = pg.evaluate("""() => [...document.images].filter(i => i.currentSrc && new URL(i.currentSrc).hostname === '127.0.0.1'
                                      && i.complete && i.naturalWidth === 0).map(i => i.currentSrc)""")
                ok_hero = pg.evaluate("() => { const i = document.querySelector('.kit-hero-photo img'); return i.complete && i.naturalWidth > 0 && /editorial|covers|art/.test(i.currentSrc) }")
                wide = pg.evaluate("document.documentElement.scrollWidth > innerWidth + 1")
                cut = pg.evaluate("""() => { const h = document.querySelector('main h1'); if (!h) return []; const cs = getComputedStyle(h);
                    const s = document.createElement('span'); s.style.cssText = `font:${cs.font};letter-spacing:${cs.letterSpacing};text-transform:${cs.textTransform};position:absolute;white-space:nowrap;visibility:hidden`;
                    document.body.appendChild(s); const out = h.textContent.split(/\\s+/).filter(w => { s.textContent = w; return s.getBoundingClientRect().width > h.clientWidth + 1 }); s.remove(); return out }""")
                if bad or not ok_hero or errs or wide or cut:
                    fails.append({"w": w, "kit": s, "bad": bad[:3], "hero": ok_hero, "errs": errs[:2], "wide": wide, "cut": cut})
                if w == 1366 and n % 40 == 0: pg.screenshot(path=str(OUT / f"{s}.png"))
            except Exception as e:
                fails.append({"w": w, "kit": s, "exc": str(e)[:200]})
        c.close()
        print(w, "kits:", len(slugs), "falhas acumuladas:", len(fails), flush=True)
    b.close()
(OUT / "fails.json").write_text(json.dumps(fails, ensure_ascii=False, indent=1), encoding="utf-8")
print("PASS" if not fails else "FAIL", len(slugs), "kits × 2 larguras;", len(fails), "falhas")
for f in fails[:10]: print(f)
sys.exit(1 if fails else 0)
