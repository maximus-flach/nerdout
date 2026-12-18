"""Abertura animada do site: aparece sempre que o site é aberto (inclusive recarregar), some sozinha (~2,4 s), não repete ao navegar, clique pula,
sem erro e sem rolagem lateral. Uso: python e2e/intro.py <saida>  (servidor estático em 127.0.0.1:4173)"""
import sys
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect
OUT = Path(sys.argv[1] if len(sys.argv) > 1 else "e2e-out/intro"); OUT.mkdir(parents=True, exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(channel="msedge", headless=True)
    for w in (390, 1366):
        c = b.new_context(viewport={"width": w, "height": 860})
        c.route("**/*", lambda r: r.continue_() if urlsplit(r.request.url).hostname == "127.0.0.1" else r.fulfill(status=503))
        c.add_init_script("Object.defineProperty(navigator, 'webdriver', { get: () => false })")
        pg = c.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.goto("http://127.0.0.1:4173/", wait_until="commit")
        intro = pg.locator(".intro")
        expect(intro).to_be_visible(timeout=8000)
        pg.wait_for_function("[...document.querySelectorAll('.intro img')].every(i=>i.complete&&i.naturalWidth>0)", timeout=2000)
        imgs = pg.evaluate("[...document.querySelectorAll('.intro img')].map(i=>i.complete&&i.naturalWidth>0)")
        assert imgs and all(imgs), imgs
        pg.screenshot(path=str(OUT / f"intro-{w}.png"))
        assert not pg.evaluate("document.documentElement.scrollWidth > innerWidth + 1")
        expect(intro).to_have_count(0, timeout=4000)
        pg.reload(wait_until="commit"); expect(pg.locator(".intro")).to_be_visible(timeout=8000)  # aba antiga/recarregar: abre de novo
        expect(pg.locator(".intro")).to_have_count(0, timeout=4000)
        pg.locator("a[href$=\"/entrar/\"]:visible").first.click(); pg.wait_for_timeout(1200)
        assert pg.locator(".intro").count() == 0, "navegar dentro do site não deve repetir a abertura"
        c2 = b.new_context(viewport={"width": w, "height": 860}); c2.add_init_script("Object.defineProperty(navigator, 'webdriver', { get: () => false })")
        c2.route("**/*", lambda r: r.continue_() if urlsplit(r.request.url).hostname == "127.0.0.1" else r.fulfill(status=503))
        p2 = c2.new_page(); p2.goto("http://127.0.0.1:4173/", wait_until="commit"); expect(p2.locator(".intro")).to_be_visible(timeout=8000)
        p2.locator(".intro").click(); expect(p2.locator(".intro")).to_have_count(0, timeout=1500)
        assert not errs, errs
        print("PASS", w, f"abertura com {len(imgs)} imagens, some sozinha, volta ao recarregar, não repete ao navegar, clique pula")
        c.close(); c2.close()
    b.close()
