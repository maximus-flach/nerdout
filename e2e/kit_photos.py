"""Capturas dos kits com foto (Home 'Seus kits' e topo da página do kit), 390 e 1366, dados só locais."""
import json, sys
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect
OUT = Path(sys.argv[1]); OUT.mkdir(parents=True, exist_ok=True)
STATE = {"v": 1, "onboardedAt": 1, "ageBand": "18+", "formats": ["activity"], "freeTime": "30 min a 1 h",
         "interests": {"violao": 1, "futebol": 1, "astronomia": 1, "psicologia": 1, "programacao": 1, "egito-antigo": 1}, "items": {}, "log": []}
with sync_playwright() as p:
    b = p.chromium.launch(channel="msedge", headless=True)
    for w in (390, 1366):
        c = b.new_context(viewport={"width": w, "height": 900})
        c.route("**/*", lambda r: r.continue_() if urlsplit(r.request.url).hostname == "127.0.0.1" else r.fulfill(status=503))
        c.add_init_script("localStorage.setItem('nerdout:v1'," + json.dumps(json.dumps(STATE)) + ")")
        pg = c.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.goto("http://127.0.0.1:4173/")
        kits = pg.locator(".my-kit")
        expect(kits.first).to_be_visible(timeout=20000)
        n = kits.count(); imgs = pg.locator(".my-kit .my-kit-photo img").count()
        assert n == imgs and n >= 6, (n, imgs)
        kits.first.scroll_into_view_if_needed(); pg.wait_for_timeout(1500)
        pg.locator("section:has(.my-kit)").screenshot(path=str(OUT / f"home-kits-{w}.png"))
        pg.goto("http://127.0.0.1:4173/interesse/astronomia/")
        expect(pg.locator(".kit-hero-photo img")).to_be_visible(timeout=20000); pg.wait_for_timeout(1200)
        pg.screenshot(path=str(OUT / f"kit-page-{w}.png"))
        assert not errs, errs
        assert not pg.evaluate("document.documentElement.scrollWidth > innerWidth + 1")
        print("PASS", w, f"{n} kits, todos com foto; página do kit com foto")
        c.close()
    b.close()
