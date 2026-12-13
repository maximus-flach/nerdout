"""Fase 5 no site com provedor interceptado (não é teste de nuvem): pessoas parecidas, "agora não", seguir,
constelação de conexões, convite de missão temática e cartão de missão temática. SQL testado em e2e/community-db.mjs.

    npm run build:webpack ; python -m http.server 4173 --bind 127.0.0.1 --directory out
    uv run --with playwright python e2e/community_ui.py --screenshots <pasta>
"""
import argparse
import json
import time
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

A = "11111111-1111-4111-8111-111111111111"
STATE = {"v": 1, "onboardedAt": 1, "ageBand": "18+", "interests": {"xadrez": 1}, "items": {}, "log": [], "personalization": {"version": 1, "timezone": "America/Sao_Paulo"}}
THEME = {"background": "#17151e", "foreground": "#ffffff", "accent": "#8a02fc", "cover": "stars", "avatar": "planet", "room": "public"}
FUT, XAD, AST = "Futebol (além de assistir)", "Xadrez", "Astronomia"
ME = {"username": "ana", "display_name": "Ana", "bio": "", "interests": [FUT, XAD, AST], "visibility": "public", "searchable": True, "show_progress": True,
      "theme": THEME, "library": [], "owner": True, "share_formats": ["book"], "hidden_items": []}
BIA = {**ME, "username": "bia", "display_name": "Bia", "interests": [XAD, AST], "owner": False}
AFFINITY = {"people": [
    {"username": "bia", "display_name": "Bia", "theme": THEME, "avatar_path": None, "shared": [AST, XAD], "room": True, "both_did": ["Cosmos"]},
    {"username": "caio", "display_name": "Caio", "theme": {**THEME, "avatar": "ball"}, "avatar_path": None, "shared": [FUT], "room": False, "both_did": []},
], "hidden": 0}
CONNECTIONS = [{"username": "bia", "display_name": "Bia", "theme": THEME, "avatar_path": None, "mutual": True, "following": True, "shared": [AST, XAD]},
               {"username": "caio", "display_name": "Caio", "theme": {**THEME, "avatar": "ball"}, "avatar_path": None, "mutual": True, "following": True, "shared": [FUT]},
               {"username": "duda", "display_name": "Duda", "theme": {**THEME, "avatar": "rocket"}, "avatar_path": None, "mutual": False, "following": True, "shared": []},
               {"username": "eli", "display_name": "Eli", "theme": {**THEME, "avatar": "dino"}, "avatar_path": None, "mutual": False, "following": False, "shared": [AST]}]
QUEST = {"id": 7, "goal": 5, "days": 7, "theme": "xadrez", "status": "active", "mine": True, "partner": "bia", "partner_name": "Bia",
         "ends_at": "2030-01-01T00:00:00Z", "me": 2, "them": 1}
calls = []


def context(browser, width):
    c = browser.new_context(viewport={"width": width, "height": 1000}, service_workers="block")
    session = {"access_token": "a.b.c", "refresh_token": "fixture", "token_type": "bearer", "expires_at": int(time.time()) + 36000,
               "user": {"id": A, "aud": "authenticated", "role": "authenticated", "email": "fixture@example.invalid", "app_metadata": {}, "user_metadata": {"age_band": "18+"}, "created_at": "2026-01-01T00:00:00Z"}}
    c.add_init_script('if(!localStorage.getItem("nerdout:owner")){localStorage.setItem("nerdout:owner",' + json.dumps(A) + ');localStorage.setItem("nerdout:auth",' + json.dumps(json.dumps(session)) + ');localStorage.setItem("nerdout:v1",' + json.dumps(json.dumps(STATE)) + ');}')

    def provider(r):
        url = urlsplit(r.request.url)
        if url.hostname == "127.0.0.1":
            return r.continue_()
        h = {"access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*"}
        reply = lambda data, status=200: r.fulfill(status=status, headers=h, body=json.dumps(data), content_type="application/json")
        if r.request.method == "OPTIONS":
            return r.fulfill(status=204, headers=h)
        body = r.request.post_data_json if r.request.method == "POST" and r.request.post_data else {}
        p = url.path
        if p.endswith("/nerdout_profile_get"):
            return reply(BIA if (body or {}).get("handle") == "bia" else ME)
        if p.endswith("/nerdout_community"):
            calls.append(("community", body["op"], body.get("args", {})))
            return reply({"affinity": AFFINITY, "connections": CONNECTIONS}.get(body["op"], {"ok": True}))
        if p.endswith("/nerdout_social"):
            op = body["op"]; calls.append(("social", op, body.get("args", {})))
            return reply({"status": {"approved": True, "admin": False}, "followers": {"followers": 1, "following": 2, "requests": []},
                          "relationship": {"incoming": "accepted", "outgoing": "accepted", "blocked": False, "mutual": True},
                          "friends": [{"username": "bia", "display_name": "Bia"}], "quests": [QUEST], "score": None}.get(op, {"ok": True}))
        if p.endswith("/nerdout_room"):
            return reply({"allowed": True, "owner": (body or {}).get("handle") is None, "layout": None, "done": [], "practice": [], "quests_done": 0})
        if "/nerdout_library" in p:
            return reply([{"payload": STATE, "updated_at": "2026-01-01T00:00:00Z"}])
        if "/nerdout_practice_events" in p:
            return reply([])
        return reply(None)
    c.route("**/*", provider)
    return c


def run(browser, base, shots, width):
    calls.clear()
    ctx = context(browser, width)
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(base + "perfil/")
    aff = page.locator("[data-testid=affinity]")
    expect(aff).to_be_visible(timeout=20000)
    expect(aff.get_by_text("Bia", exact=True)).to_be_visible()
    expect(aff.get_by_label("Em comum: Astronomia, Xadrez")).to_be_visible()
    expect(aff.get_by_text("✓ vocês dois: Cosmos")).to_be_visible()
    expect(aff.get_by_text("Futebol", exact=True)).to_be_visible()  # nome curto do interesse
    page.wait_for_timeout(900)
    aff.screenshot(path=str(shots / f"affinity-{width}.png"))
    aff.get_by_role("button", name="Agora não: Caio").click()
    expect(aff.get_by_text("Caio", exact=True)).to_have_count(0)
    expect(aff.get_by_role("button", name="Mostrar ocultados (1)")).to_be_visible()
    assert ("community", "affinity_dismiss", {"username": "caio"}) in calls
    aff.get_by_role("button", name="Seguir").click()
    expect(aff.get_by_role("button", name="✓ Seguindo")).to_be_visible()
    assert ("social", "follow", {"username": "bia"}) in calls
    expect(aff.get_by_role("link", name="Ver quarto")).to_have_attribute("href", "/u/?nome=bia#quarto")

    con = page.locator("[data-testid=connections]")
    expect(con).to_be_visible()
    expect(con.get_by_role("link", name="@bia, vocês se seguem, 2 em comum")).to_be_attached()
    con.scroll_into_view_if_needed(); page.wait_for_timeout(1500)
    con.screenshot(path=str(shots / f"connections-{width}.png"))
    # arrastar gira o universo (os planetas mudam de lugar) e não navega
    uv = con.locator(".uv-box"); bb = uv.bounding_box()
    before = con.locator(".uv-planet").first.evaluate("e => e.style.transform")
    page.mouse.move(bb["x"] + bb["width"] * .2, bb["y"] + bb["height"] * .5); page.mouse.down()
    page.mouse.move(bb["x"] + bb["width"] * .7, bb["y"] + bb["height"] * .35, steps=12); page.mouse.up()
    page.wait_for_timeout(300)
    assert con.locator(".uv-planet").first.evaluate("e => e.style.transform") != before, "arrastar não girou"
    assert "/perfil" in page.url
    con.locator(".uv-planet").first.focus(); expect(con.locator(".uv-card")).to_be_visible()
    page.wait_for_timeout(400); con.screenshot(path=str(shots / f"connections-drag-{width}.png"))

    # convite temático a partir do perfil da Bia (seguem-se mutuamente)
    page.goto(base + "u/?nome=bia")
    page.get_by_role("button", name="Convidar para missão").click()
    theme = page.get_by_role("group", name="Tema da missão")
    expect(theme).to_be_visible(timeout=15000)
    theme.get_by_role("button", name="Xadrez").click()
    expect(page.get_by_role("option", name="5 conclusões ou práticas")).to_be_attached()
    page.wait_for_timeout(500)
    page.locator("form:has([aria-label='Tema da missão'])").screenshot(path=str(shots / f"quest-theme-{width}.png"))
    page.get_by_role("button", name="Enviar convite").click()
    expect(page.get_by_text("Convite enviado", exact=False)).to_be_visible()
    sent = [c for c in calls if c[1] == "quest_invite_theme"]
    assert sent and sent[0][2]["theme"] == "xadrez" and sent[0][2]["username"] == "bia", sent

    # cartão de missão temática
    page.goto(base + "missoes/")
    expect(page.locator("[data-testid=quest-theme]")).to_contain_text("Xadrez", timeout=20000)
    page.wait_for_timeout(800)
    page.locator(".mission-card").first.screenshot(path=str(shots / f"quest-card-{width}.png"))
    assert not page.evaluate("document.documentElement.scrollWidth > window.innerWidth + 1"), "overflow"
    assert not errors, errors
    print(f"PASS {width}px: afinidade com explicação, agora não, seguir, ver quarto, conexões, convite temático, cartão temático")
    ctx.close()


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--base", default="http://127.0.0.1:4173/")
    ap.add_argument("--screenshots", default="e2e-shots")
    a = ap.parse_args()
    shots = Path(a.screenshots); shots.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        b = p.chromium.launch(channel="msedge", headless=True, args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
        for w in (390, 1366):
            run(b, a.base, shots, w)
        b.close()
    print("Provedor interceptado: não valida a nuvem.")
