"""Check the local static redesign in Edge using a signed-out browser context."""

import argparse
import json
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


STATE = {
    "v": 1, "onboardedAt": 1, "ageBand": "18+", "formats": ["activity"],
    "freeTime": "30 min a 1 h", "interests": {"astronomia": 1, "culinaria": 1},
    "requested": [], "items": {}, "history": [], "topics": {}, "topicHistory": [],
    "ext": {}, "log": [], "guideFeedback": {},
}

ROUTES = {
    "home": ("", None),
    "explorar": ("explorar/", "Explorar"),
    "fazer": ("fazer/", "Fazer"),
    "missoes": ("missoes/", "Missões"),
    "perfil": ("perfil/", None),
    "atividade": ("conteudo/act-astronomia-0/", "Caça aos planetas a olho nu"),
}


def check_fazer(page):
    expect(page.get_by_text("Desafio do dia")).to_be_visible()
    expect(page.get_by_role("heading", name="Pra você")).to_be_visible()
    cards = page.locator(".activity-gallery article.act-card")
    expect(cards).to_have_count(24)
    expect(page.get_by_role("button", name="Fiz!", exact=True)).to_have_count(0)
    page.locator("details.act-filters summary").click()
    expect(page.get_by_label("Tempo disponível")).to_be_visible()
    card = cards.last
    card.locator("button.act-save").click()
    expect(card.locator("button.act-save")).to_have_attribute("aria-pressed", "true")
    page.get_by_role("button", name="Salvas", exact=True).click()
    expect(cards).to_have_count(1)
    page.get_by_role("button", name="Todas", exact=True).click()
    page.get_by_role("searchbox", name="Buscar atividades").fill("paleontologia")
    expect(cards.first).to_be_visible()
    expect(cards).to_have_count(4)


def check_activity(page):
    expect(page.get_by_text("Encontre a Lua, Vênus e Júpiter", exact=False).first).to_be_visible()
    expect(page.get_by_role("link", name="Ficha sem tela para imprimir")).to_be_visible()
    expect(page.locator(".act-hero img").first).to_be_visible()
    page.get_by_role("button", name="Fiz!", exact=True).click()
    expect(page.get_by_role("button", name="✓ Fiz!")).to_be_visible()


def check_kit(page):
    page.get_by_role("searchbox", name="Filtrar kits").fill("xadrez")
    kit = page.locator(".kit-gallery a[href*='/interesse/xadrez/']")
    expect(kit).to_be_visible()
    kit.click()
    expect(page.get_by_role("heading", name="Xadrez", exact=True)).to_be_visible()


def check_media(page, paths):
    broken = page.evaluate(
        """async (paths) => {
            const broken = [];
            for (let i = 0; i < paths.length; i += 12) {
                await Promise.all(paths.slice(i, i + 12).map(async (path) => {
                    const img = new Image();
                    img.src = new URL(path, location.origin).href;
                    try {
                        await img.decode();
                    } catch {
                        broken.push(path);
                    }
                }));
            }
            return broken;
        }""",
        paths,
    )
    assert not broken, broken


def take_screenshot(page, path):
    page.evaluate(
        """async () => {
            const images = [...document.querySelectorAll('main img[src*="/art/editorial/"]')];
            await Promise.all(images.filter((image) => {
                const bounds = image.getBoundingClientRect();
                return bounds.bottom > 0 && bounds.top < innerHeight &&
                    bounds.right > 0 && bounds.left < innerWidth;
            }).map((image) => image.decode()));
        }"""
    )
    page.screenshot(path=path, animations="disabled")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base", default="http://127.0.0.1:4173/")
    parser.add_argument("--screenshots", required=True, type=Path)
    args = parser.parse_args()
    base = args.base.rstrip("/") + "/"
    args.screenshots.mkdir(parents=True, exist_ok=True)
    manifest_path = Path(__file__).resolve().parents[1] / "src/data/editorial-media.json"
    assets = json.loads(manifest_path.read_text(encoding="utf-8"))["assets"]
    checks = {"explorar": check_kit, "fazer": check_fazer, "atividade": check_activity}

    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(channel="msedge")
        for width, height in ((390, 844), (768, 900), (1366, 900)):
            page = browser.new_page(viewport={"width": width, "height": height}, reduced_motion="reduce")
            errors = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.add_init_script(
                "localStorage.setItem('nerdout:v1', " + json.dumps(json.dumps(STATE)) + ")"
            )
            for name, (route, heading) in ROUTES.items():
                response = page.goto(base + route, wait_until="domcontentloaded")
                assert response and response.ok, (width, route, response)
                if heading:
                    expect(page.get_by_role("heading", name=heading, exact=True)).to_be_visible()
                else:
                    expect(page.locator("main").first).to_be_visible()
                consent = page.get_by_role("button", name="Entendi", exact=True)
                if consent.is_visible():
                    consent.click()
                if name == "missoes":
                    expect(page.get_by_role("link", name="Entrar ou criar conta")).to_be_visible()
                if name in {"explorar", "fazer", "missoes", "atividade"}:
                    media = page.locator('main img[src*="/art/editorial/"]').first
                    expect(media).to_be_visible()
                    media.evaluate("(img) => img.decode()")
                page.evaluate("document.fonts.ready")
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"), (width, route)
                if width != 768:
                    take_screenshot(page, args.screenshots / f"{name}-{width}.png")
                    if name == "fazer":
                        page.locator(".activity-gallery").evaluate(
                            "(gallery) => gallery.scrollIntoView({block: 'start'})"
                        )
                        take_screenshot(page, args.screenshots / f"galeria-{width}.png")
                if name in checks:
                    checks[name](page)
            if width == 1366:
                check_media(page, [base + asset["path"] for asset in assets.values()])
                response = page.goto(base + "creditos/")
                assert response and response.ok
                expect(page.locator("main li")).to_have_count(len(assets))
                print(f"PASS {len(assets)} editorial WebPs served and decoded by Edge")
            assert not errors, errors
            print(f"PASS {width} px")
            page.close()
        browser.close()


if __name__ == "__main__":
    main()
