"""Local Edge acceptance. All external requests are intercepted or blocked."""
import json
import os
import sys
import time
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import expect, sync_playwright

BASE = (sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:4173").rstrip("/")
assert urlsplit(BASE).hostname == "127.0.0.1"
SCRATCH = Path(os.environ.get("NERDOUT_SCRATCH", "C:/Users/User/AppData/Local/hermes/cache/scratch")) / "nerdout-phases"
SCRATCH.mkdir(parents=True, exist_ok=True)
at = 1767236400000  # 2026-01-01 03:00 UTC, still December in New York
item = "act-poesia-1"
OLD = {"v": 1, "onboardedAt": 1, "ageBand": "16-17", "interests": {"poesia": 1},
       "items": {item: {"status": "done", "doneAt": at, "updatedAt": at}},
       "log": [{"id": item, "status": "done", "at": at}]}


def browser_context(browser, width=390, initial=None, owner=None):
    ctx = browser.new_context(viewport={"width": width, "height": 900}, service_workers="block",
                              reduced_motion="reduce", timezone_id="UTC")
    errors = []
    writes = []

    def route(r):
        url = urlsplit(r.request.url)
        if url.hostname == "127.0.0.1":
            return r.continue_()
        if url.hostname and url.hostname.endswith(".supabase.co"):
            if r.request.method not in ("OPTIONS", "GET"):
                writes.append((r.request.method, url.path))
            return r.fulfill(status=204 if r.request.method == "OPTIONS" else 503, headers={
                "access-control-allow-origin": "*", "access-control-allow-headers": "*",
                "access-control-allow-methods": "*",
            })
        return r.abort()

    ctx.route("**/*", route)
    if initial is not None:
        ctx.add_init_script(f'if (!localStorage.getItem("nerdout:v1")) localStorage.setItem("nerdout:v1", {json.dumps(json.dumps(initial))});')
    if owner:
        ctx.add_init_script(f'if (!localStorage.getItem("nerdout:owner")) localStorage.setItem("nerdout:owner", {json.dumps(owner)});')
    page = ctx.new_page()
    page.on("pageerror", lambda err: errors.append(str(err)))
    return ctx, page, errors, writes


def button(page, name):
    return page.get_by_role("button", name=name, exact=True)


def capture(page, name):
    page.screenshot(path=str(SCRATCH / f"{name}.png"), full_page=False)
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), (name, page.evaluate("[...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().right>innerWidth+1).slice(0,12).map(e=>({tag:e.tagName,cls:e.className,w:e.getBoundingClientRect().width,right:e.getBoundingClientRect().right,parents:[e.parentElement,e.parentElement.parentElement,e.parentElement.parentElement.parentElement].map(x=>({tag:x.tagName,cls:x.className,position:getComputedStyle(x).position,overflow:getComputedStyle(x).overflow,height:getComputedStyle(x).height}))}))"))


def advance(page, answer, next_button="Continuar"):
    button(page, answer).click()
    button(page, next_button).click()


def full(browser, width):
    ctx, page, errors, writes = browser_context(browser, width)
    page.goto(BASE + "/?utm_source=fixture&utm_campaign=local&utm_term=discard")
    expect(page.get_by_role("link", name="Entrar e restaurar")).to_be_visible()
    capture(page, f"entry-{width}")
    button(page, "Começar").click()
    button(page, "Menor de 18").click()
    advance(page, "16–17")
    advance(page, "1 a 3 h")
    advance(page, "Depende do dia")
    button(page, "Não sei por onde começar").click()
    button(page, "Ainda não sei do que gosto").click()
    advance(page, "Acabo rolando as redes sociais")
    button(page, "Ganhar conhecimento").click()
    advance(page, "Rolar menos as redes sociais")
    page.get_by_role("searchbox", name="Buscar interesses").fill("psicanálise")
    expect(button(page, "Psicanálise")).to_be_visible()
    page.get_by_role("searchbox", name="Buscar interesses").fill("poesia")
    advance(page, "Poesia")
    advance(page, "5 min")
    button(page, "Missões com outras pessoas").click()
    advance(page, "Projetos")
    advance(page, "2 dias")
    button(page, "Dev Maximus").click()
    page.goto(BASE + "/entrar/")
    page.goto(BASE + "/?utm_source=wrong")
    button(page, "Retomar de onde parei").click()
    expect(button(page, "Dev Maximus")).to_have_attribute("aria-pressed", "true")
    button(page, "Voltar").click()
    expect(button(page, "2 dias")).to_have_attribute("aria-pressed", "true")
    button(page, "Continuar").click()
    button(page, "Montar meu universo").click()
    expect(page.get_by_text("Etapa 12 de 12")).to_be_visible()
    expect(page.get_by_text("5 min estimados · R$ 0")).to_be_visible()
    capture(page, f"result-{width}")
    button(page, "Experimentar agora").click()
    page.wait_for_url("**/conteudo/**")
    activity_url = page.url
    state = page.evaluate('JSON.parse(localStorage.getItem("nerdout:v1"))')
    assert state["ageBand"] == "16-17" and state["personalization"]["ageCohort"] == "under18"
    assert state["personalization"]["acquisition"] == {"manual": "dev-maximus", "utm": {"utm_source": "fixture", "utm_campaign": "local"}}
    assert state["personalization"]["baseline"]["declaredAt"] > 0
    assert state["personalization"]["obstacles"] == ["start", "interests", "scrolling"]
    page.goto(BASE + "/")
    expect(page.get_by_text("0 de 2 dias de prática")).to_be_visible()
    button(page, "Ver sugestões").click()
    panel = page.get_by_role("region", name="O que cabe agora?")
    assert 0 < panel.get_by_role("article").count() <= 3
    expect(panel.get_by_text("5 min estimados", exact=False).first).to_be_visible()
    if width >= 768:
        logo = page.get_by_role("link", name="NerdOut, início").first.bounding_box()
        nav = page.get_by_role("navigation", name="Principal").first.bounding_box()
        assert logo["x"] + logo["width"] <= nav["x"], (logo, nav)
    capture(page, f"home-{width}")
    panel.get_by_text("Filtros avançados", exact=True).click()
    panel.get_by_role("button", name="Ativa").click()
    panel.get_by_role("button", name="R$ 0", exact=True).click()
    button(page, "Ver sugestões").click()
    expect(panel.get_by_text("Nenhuma sugestão", exact=False)).to_be_visible()
    page.goto(activity_url)
    button(page, "Comecei").click()
    page.goto(BASE + "/missoes/")
    expect(page.get_by_text("0 de 2 dias de prática")).to_be_visible()
    page.goto(activity_url)
    button(page, "Fiz!").click()
    page.goto(BASE + "/missoes/")
    expect(page.get_by_text("1 de 2 dias de prática")).to_be_visible()
    page.goto(activity_url)
    button(page, "✓ Fiz!").click()
    page.goto(BASE + "/missoes/")
    expect(page.get_by_text("0 de 2 dias de prática")).to_be_visible()
    assert not errors and not writes, (errors, writes)
    ctx.close()
    print(f"PASS 12 steps, retained draft/back, feasible five minutes, filters, journey done and undo at {width}px", flush=True)


def skip_and_safety(browser):
    ctx, page, errors, writes = browser_context(browser)
    page.goto(BASE)
    button(page, "Começar").click()
    button(page, "Menor de 18").click()
    button(page, "Menos de 11").click()
    expect(page.get_by_role("heading", name="O NerdOut começa aos 11 anos")).to_be_visible()
    assert page.evaluate('localStorage.getItem("nerdout:v1")') is None
    page.reload()
    button(page, "Retomar de onde parei").click()
    expect(page.get_by_role("heading", name="O NerdOut começa aos 11 anos")).to_be_visible()
    button(page, "Corrigir minha faixa").click()
    advance(page, "Prefiro não responder")
    for _ in range(4):
        button(page, "Pular").click()
    button(page, "Me ajude a descobrir").click()
    advance(page, "5 min")
    button(page, "Pular").click()
    button(page, "Decidir depois").click()
    button(page, "Pular").click()
    expect(page.get_by_role("heading", name="Seu universo começa aqui")).to_be_visible()
    page.get_by_role("link", name="Abrir mapa completo").click()
    page.wait_for_url("**/mapa/**")
    state = page.evaluate('JSON.parse(localStorage.getItem("nerdout:v1"))')
    assert state["ageBand"] is None and state["onboardedAt"]
    assert state["personalization"]["ageCohort"] == "unknown"
    assert state["personalization"]["commitment"] is None and "baseline" not in state["personalization"]
    assert not errors and not writes, (errors, writes)
    ctx.close()
    print("PASS under 11 blocked across reload, unknown completes, all optional steps skipped", flush=True)


def legacy_and_wrapped(browser):
    initial = {**OLD, "personalization": {"version": 1, "timezone": "America/New_York"}}
    ctx, page, errors, writes = browser_context(browser, initial=initial)
    page.clock.set_fixed_time("2026-01-01T05:01:00Z")
    page.goto(BASE)
    expect(page.get_by_role("heading", name="O que cabe agora?")).to_be_visible()
    page.goto(BASE + "/wrapped/?p=ano-passado")
    expect(page.get_by_text("NerdOut Wrapped · Seu 2025")).to_be_visible()
    expect(page.get_by_text("horas estimadas")).to_be_visible()
    button(page, "Este ano").click()
    expect(page.get_by_text("NerdOut Wrapped · Seu 2026")).to_be_visible()
    expect(page.get_by_text("Ainda não há conclusões", exact=False)).to_be_visible()
    assert not errors and not writes, (errors, writes)
    ctx.close()
    ctx, page, errors, writes = browser_context(browser)
    page.goto(BASE + "/entrar/#backup")
    legacy = {**OLD, "ext": {"wp-fixture": {"id": "wp-fixture", "kind": "read", "title": "Fixture",
                                            "minAge": 11, "url": "https://pt.wikipedia.org/wiki/Poesia"}}}
    page.get_by_label("Restaurar backup JSON").set_input_files(
        {"name": "legacy-fixture.json", "mimeType": "application/json", "buffer": json.dumps(legacy).encode()}
    )
    button(page, "Confirmar restauração").click()
    expect(page.get_by_text("Backup restaurado neste aparelho.")).to_be_visible()
    page.goto(BASE)
    expect(page.get_by_role("heading", name="O que cabe agora?")).to_be_visible()
    restored = page.evaluate('JSON.parse(localStorage.getItem("nerdout:v1"))')
    assert restored["items"] == OLD["items"] and restored["log"] == OLD["log"]
    assert restored["ext"]["wp-fixture"]["url"] == "https://pt.wikipedia.org/wiki/Poesia"
    assert not errors and not writes, (errors, writes)
    ctx.close()
    ctx, page, errors, writes = browser_context(browser, initial=OLD, owner="signed-out-fixture")
    page.goto(BASE)
    expect(page.get_by_role("heading", name="O que vamos explorar?")).to_be_visible()
    assert page.evaluate('JSON.parse(localStorage.getItem("nerdout:library:signed-out-fixture")).interests.poesia') == 1
    assert not errors and not writes, (errors, writes)
    ctx.close()
    print("PASS existing library and v1 file import, January Wrapped in New York, signed-out owner isolated offline", flush=True)


def account_fixture(browser):
    user = "00000000-0000-4000-8000-000000000002"
    other = "00000000-0000-4000-8000-000000000003"
    ctx, page, errors, writes = browser_context(browser, initial=OLD, owner=other)
    session = {
        "access_token": "a.b.c", "refresh_token": "fixture", "token_type": "bearer", "expires_at": int(time.time()) + 36000,
        "user": {"id": user, "aud": "authenticated", "role": "authenticated", "email": "fixture@example.invalid",
                 "app_metadata": {}, "user_metadata": {}, "created_at": "2026-01-01T00:00:00Z"},
    }
    ctx.add_init_script(f'localStorage.setItem("nerdout:auth", {json.dumps(json.dumps(session))});')
    cloud = {**OLD, "items": {}, "log": [], "interests": {"astronomia": 1}}
    requests = []

    def provider(r):
        headers = {"access-control-allow-origin": "*", "access-control-allow-headers": "*",
                   "access-control-allow-methods": "*"}
        if r.request.method == "OPTIONS":
            return r.fulfill(status=204, headers=headers)
        if "/nerdout_library" in r.request.url:
            requests.append(r.request.method)
            assert f"user_id=eq.{user}" in r.request.url
            assert r.request.method == "GET"
            return r.fulfill(status=200, headers=headers, json=[{"payload": cloud, "updated_at": "2026-01-01T00:00:00Z"}])
        if "/auth/v1/logout" in r.request.url:
            return r.abort("internetdisconnected")
        return r.fulfill(status=200, headers=headers, json=None, body="null", content_type="application/json")

    page.route("**/*.supabase.co/**", provider)
    page.goto(BASE + "/entrar/")
    expect(page.get_by_text("Biblioteca salva na conta", exact=False)).to_be_visible(timeout=15000)
    assert requests == ["GET"], requests
    assert page.evaluate('JSON.parse(localStorage.getItem("nerdout:v1")).interests') == cloud["interests"]
    assert page.evaluate(f'JSON.parse(localStorage.getItem("nerdout:library:{other}")).interests') == OLD["interests"]
    button(page, "Sair").click()
    expect(page.get_by_role("heading", name="Entrar", exact=True)).to_be_visible()
    page.wait_for_function("localStorage.getItem('nerdout:owner') === 'guest'")
    assert page.evaluate('localStorage.getItem("nerdout:auth")') is None
    assert page.evaluate('JSON.parse(localStorage.getItem("nerdout:v1")).interests') == {}
    assert not errors and not writes, (errors, writes)
    ctx.close()
    print("PASS intercepted account switch and offline local logout, no library write attempted", flush=True)


with sync_playwright() as p:
    browser = p.chromium.launch(channel="msedge")
    for width in (390, 768, 1366):
        full(browser, width)
    skip_and_safety(browser)
    legacy_and_wrapped(browser)
    account_fixture(browser)
    browser.close()
