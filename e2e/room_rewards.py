"""Fase 4 no site: marco de prática → celebração → peça no quarto → motivo → visibilidade. Quarto antigo intacto.

Dados só no navegador do Playwright; tudo que não é 127.0.0.1 é interceptado (nenhuma conta real).

    npm run build:webpack ; python -m http.server 4173 --bind 127.0.0.1 --directory out
    uv run --with playwright python e2e/room_rewards.py --screenshots <pasta>
"""
import argparse
import json
import re
import time
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

PELE = "wd-q105694930"
NOW = int(time.time() * 1000)
STATE = {
    "v": 1, "onboardedAt": 1, "ageBand": "18+", "formats": ["activity"], "freeTime": "30 min a 1 h",
    "interests": {"futebol": 1}, "requested": [], "history": [], "topics": {}, "topicHistory": [], "ext": {}, "guideFeedback": {},
    "items": {PELE: {"status": "done", "updatedAt": NOW, "doneAt": NOW}}, "log": [{"id": PELE, "status": "done", "at": NOW}],
}
OLD = {"v": 1, "wall": "#e9b9a0", "wallTex": "tijolo", "floor": "#a5683f", "floorTex": "madeira", "mood": "dia", "led": "#b66dff",
       "items": [{"id": "d2", "t": "cama", "x": .9, "z": -1.7, "r": 0, "c": 0}, {"id": "m1", "t": "m-bola", "ref": PELE, "x": 1.4, "z": .9, "r": 0, "c": 0}]}
ARGS = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]


def stored(page):
    return json.loads(page.evaluate("localStorage.getItem('nerdout:room:guest') ?? localStorage.getItem('nerdout:room')"))


def run(browser, base, shots, width):
    ctx = browser.new_context(viewport={"width": width, "height": 1000}, service_workers="block")
    ctx.route("**/*", lambda r: r.continue_() if urlsplit(r.request.url).hostname == "127.0.0.1" else r.fulfill(status=503, headers={"access-control-allow-origin": "*"}))
    ctx.add_init_script("if (!localStorage.getItem('nerdout:v1')) {"
                        f"localStorage.setItem('nerdout:v1', {json.dumps(json.dumps(STATE))});"
                        f"localStorage.setItem('nerdout:room', {json.dumps(json.dumps(OLD))}); }}")
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("dialog", lambda d: d.accept())

    # 1) registro manual de futebol → primeiro marco → celebração com a peça
    page.goto(base + "praticar/")
    btn = lambda n: page.get_by_role("button", name=n, exact=True)
    btn("Registrar manualmente").click()
    page.get_by_label("O que vai praticar?").fill("Treino de passe")
    page.get_by_label("Minutos praticados").fill("20")
    btn("Confirmar registro manual").click()
    burst = page.locator("[data-testid=reward-burst]")
    expect(burst).to_be_visible(timeout=15000)
    expect(burst).to_contain_text("Primeira prática")
    expect(burst).to_contain_text("Futebol")
    page.wait_for_timeout(1500)
    burst.screenshot(path=str(shots / f"reward-burst-{width}.png"))
    # mesma sessão editada/regravada não celebra de novo; segunda sessão (sem novo marco) também não
    btn("Fechar celebração").click()
    btn("Registrar manualmente").click()
    page.get_by_label("O que vai praticar?").fill("Chute a gol")
    page.get_by_label("Minutos praticados").fill("10")
    btn("Confirmar registro manual").click()
    page.wait_for_timeout(800)
    expect(burst).to_have_count(0)

    # 2) quarto: marco aparece em "O que eu fiz" e entra no quarto com ref de prática
    page.goto(base + "quarto-lab/")
    expect(page.locator(".room3d canvas")).to_be_visible(timeout=60000)
    page.get_by_role("button", name="✎ Decorar quarto").click()
    rewards = page.locator("[data-testid=practice-rewards]")
    expect(rewards).to_be_visible(timeout=15000)
    if width == 1366:
        page.wait_for_timeout(2500)
        page.locator("aside[aria-label=Decorar]").screenshot(path=str(shots / "room-catalog-rewards.png"))
    page.get_by_role("button", name="Colocar no quarto: Primeira prática em Futebol").click()
    items = stored(page)["items"]
    placed = [i for i in items if i.get("ref") == "pr:futebol:1"]
    assert len(placed) == 1 and placed[0]["t"] == "m-bola", placed
    # quarto antigo intacto: cama e Pelé continuam com id/posição
    for old in OLD["items"]:
        new = next(i for i in items if i["id"] == old["id"])
        assert all(new.get(k) == old.get(k) for k in ("t", "x", "z", "r", "ref")), (old, new)

    # 3) visibilidade por peça (o painel do objeto selecionado abre logo após colocar)
    vis = page.get_by_role("group", name="Quem visita vê")
    expect(vis).to_be_visible()
    vis.get_by_role("button", name="Só a peça").click()
    assert next(i for i in stored(page)["items"] if i.get("ref") == "pr:futebol:1")["h"] == 2
    vis.get_by_role("button", name="Peça e motivo").click()
    assert "h" not in next(i for i in stored(page)["items"] if i.get("ref") == "pr:futebol:1")
    page.get_by_role("button", name="fechar", exact=True).click()
    page.get_by_role("button", name="✓ Terminar").click()

    # 4) tocar na peça (chip acessível) mostra o motivo
    page.get_by_role("button", name=re.compile("Bola de futebol · Primeira prática")).click()
    reason = page.locator("[data-testid=room-reason]")
    expect(reason).to_contain_text("Marco de prática")
    expect(page.locator("[data-testid=practice-reason]")).to_contain_text("1 sessão confirmada em Futebol")
    page.wait_for_timeout(1200)
    page.locator("#quarto").screenshot(path=str(shots / f"room-practice-reason-{width}.png"))
    # Pelé → bola continua
    page.get_by_role("button", name=re.compile("Bola de futebol · Pelé")).click()
    expect(reason).to_contain_text("Pelé")
    overflow = page.evaluate("document.documentElement.scrollWidth > window.innerWidth + 1")
    assert not overflow, "overflow horizontal"
    assert not errors, errors
    print(f"PASS {width}px: celebração única, peça de prática colocada, motivo, visibilidade, Pelé→bola, layout antigo intacto")
    ctx.close()


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--base", default="http://127.0.0.1:4173/")
    ap.add_argument("--screenshots", default="e2e-shots")
    a = ap.parse_args()
    shots = Path(a.screenshots); shots.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        b = p.chromium.launch(channel="msedge", headless=True, args=ARGS)
        for w in (390, 1366):
            run(b, a.base, shots, w)
        b.close()
