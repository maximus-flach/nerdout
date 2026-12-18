"""Capturas da nova entrada (onboarding) etapa por etapa, 390 e 1366, sem dados salvos.
Uso: python e2e/onboarding_shots.py <saida>  (servidor estático em 127.0.0.1:4173)"""
import sys
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect
OUT = Path(sys.argv[1] if len(sys.argv) > 1 else "e2e-out/onboarding"); OUT.mkdir(parents=True, exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(channel="msedge", headless=True)
    for w in (390, 1366):
        c = b.new_context(viewport={"width": w, "height": 860})
        c.route("**/*", lambda r: r.continue_() if urlsplit(r.request.url).hostname == "127.0.0.1" else r.fulfill(status=503))
        pg = c.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.goto("http://127.0.0.1:4173/"); pg.wait_for_timeout(1500)
        pg.screenshot(path=str(OUT / f"{w}-01.png"))
        pg.get_by_role("button", name="Começar").click(); pg.wait_for_timeout(700)
        pg.get_by_role("button", name="18 a 24").click(); pg.wait_for_timeout(400); pg.screenshot(path=str(OUT / f"{w}-02.png"))
        for n in range(3, 7):
            pg.get_by_role("button", name="Continuar").click(); pg.wait_for_timeout(600)
            opts = pg.locator(".ob-option"); opts.nth(0).click(); opts.nth(2).click() if n in (5, 6) else None; pg.wait_for_timeout(350)
            pg.screenshot(path=str(OUT / f"{w}-{n:02d}.png"))
        pg.get_by_role("button", name="Continuar").click(); pg.wait_for_timeout(900)
        tiles = pg.locator(".ob-photo"); expect(tiles.first).to_be_visible()
        n_pop = tiles.count(); tiles.nth(0).click(); tiles.nth(3).click(); pg.wait_for_timeout(500)
        pg.screenshot(path=str(OUT / f"{w}-07a.png"), full_page=True)
        pg.locator(".ob-cat", has_text="Ciência").click(); pg.wait_for_timeout(900)
        n_cie = pg.locator(".ob-photo").count(); pg.locator(".ob-photo").nth(1).click(); pg.wait_for_timeout(400)
        pg.screenshot(path=str(OUT / f"{w}-07b.png"))
        imgs_bad = pg.evaluate("[...document.querySelectorAll('.ob-photo img, .obj3d')].filter(i=>i.complete&&i.naturalWidth===0).length")
        pg.get_by_role("button", name="Continuar").click(); pg.wait_for_timeout(600)
        pg.locator(".ob-option").nth(1).click(); pg.screenshot(path=str(OUT / f"{w}-08.png"))
        pg.get_by_role("button", name="Continuar").click(); pg.wait_for_timeout(600)
        pg.locator(".ob-option").nth(0).click(); pg.locator(".ob-option").nth(2).click(); pg.screenshot(path=str(OUT / f"{w}-09.png"))
        pg.get_by_role("button", name="Continuar").click(); pg.wait_for_timeout(600)
        pg.locator(".ob-option").nth(2).click(); pg.screenshot(path=str(OUT / f"{w}-10.png"))
        pg.get_by_role("button", name="Continuar").click(); pg.wait_for_timeout(600)
        pg.locator(".ob-option").nth(0).click(); pg.screenshot(path=str(OUT / f"{w}-11.png"))
        pg.get_by_role("button", name="Montar meu universo").click(); pg.wait_for_timeout(1500)
        pg.screenshot(path=str(OUT / f"{w}-12.png"), full_page=True)
        wide = pg.evaluate("document.documentElement.scrollWidth > innerWidth + 1")
        assert not errs and not imgs_bad and not wide, (errs, imgs_bad, wide)
        print("PASS", w, f"populares={n_pop} ciência={n_cie} sem erro, sem imagem quebrada, sem rolagem lateral")
        c.close()
    b.close()
