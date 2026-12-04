"""Apagar tudo e recomeçar: volta ao onboarding, recupera a navegação e não mexe na biblioteca da conta.
O Supabase é simulado: nenhuma chamada sai para o serviço real."""
import json, re, sys, time
from playwright.sync_api import sync_playwright, expect
BASE = (sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:4173").rstrip("/")
STATE = {"v": 1, "onboardedAt": 1, "ageBand": "18+", "formats": [], "freeTime": None, "interests": {"astronomia": 1}, "requested": [],
         "items": {"act-astronomia-0": {"status": "done", "updatedAt": 1, "doneAt": 1}}, "history": [], "topics": {}, "topicHistory": [], "ext": {}, "log": []}
USER = {"id": "00000000-0000-4000-8000-000000000001", "aud": "authenticated", "role": "authenticated", "email": "qa@example.com", "app_metadata": {}, "user_metadata": {}, "created_at": "2026-01-01T00:00:00Z"}
fails = []

def local(pg): return json.loads(pg.evaluate("localStorage.getItem('nerdout:v1')") or "{}")

def scenario(b, name, signed, api="ok"):
    ctx = b.new_context(viewport={"width": 390, "height": 844}, service_workers="block")
    pg = ctx.new_page(); writes = []; errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    def cloud(route):
        r = route.request
        if r.method == "OPTIONS":
            return route.fulfill(status=204, headers={"access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*"})
        if "/rest/v1/" in r.url and r.method != "GET": writes.append(r.post_data)
        if api == "offline" and "/auth/" in r.url: return route.abort()
        if api == "slow" and r.method == "GET": held.append(route); return
        body = [{"payload": STATE, "updated_at": "2026-01-01T00:00:00Z"}] if r.method == "GET" else []
        route.fulfill(status=200, headers={"access-control-allow-origin": "*"}, content_type="application/json", body=json.dumps(body))
    held = []
    pg.route("**/*.supabase.co/**", cloud)
    pg.goto(BASE + "/legal/termos/")
    pg.evaluate("s => localStorage.setItem('nerdout:v1', s)", json.dumps(STATE))
    if signed:
        session = {"access_token": "a.b.c", "refresh_token": "r", "token_type": "bearer", "expires_in": 36000, "expires_at": int(time.time()) + 36000, "user": USER}
        pg.evaluate("s => localStorage.setItem('nerdout:auth', s)", json.dumps(session))
    try:
        pg.goto(BASE + "/perfil/")
        expect(pg.locator("nav[aria-label=Principal]:visible")).to_have_count(1)
        pg.wait_for_timeout(1000); writes.clear()
        pg.get_by_role("button", name="Apagar tudo e recomeçar").click()
        pg.get_by_role("button", name=re.compile("^Confirmar: apagar")).click()
        expect(pg).to_have_url(BASE + "/", timeout=5000)
        expect(pg.get_by_role("heading", level=1)).to_contain_text("exploring")
        for route in held:
            route.fulfill(status=200, headers={"access-control-allow-origin": "*"}, content_type="application/json", body=json.dumps([{"payload": STATE, "updated_at": "2026-01-01T00:00:00Z"}]))
        pg.wait_for_timeout(2500)  # passa do atraso de 1,5 s da sincronização
        assert not writes, f"reset gravou na conta: {writes[:1]}"
        assert not local(pg).get("onboardedAt"), "biblioteca antiga voltou sozinha"
        pg.reload(); expect(pg.get_by_role("heading", level=1)).to_contain_text("exploring")
        pg.wait_for_timeout(1500)
        assert not local(pg).get("onboardedAt"), "biblioteca antiga voltou ao recarregar"
        assert not pg.evaluate("localStorage.getItem('nerdout:auth')"), "sessão continuou no aparelho"
        pg.get_by_role("button", name="18+", exact=True).click(); pg.get_by_role("button", name="Começar →").click()
        pg.get_by_role("button", name="Xadrez", exact=True).click(); pg.get_by_role("button", name="Continuar (1) →").click()
        pg.get_by_role("button", name="Continuar →", exact=True).click(); pg.get_by_role("button", name="Ver meus kits").click()
        nav = pg.locator("nav[aria-label=Principal]:visible"); expect(nav.get_by_role("link")).to_have_count(5)
        for label, path in [("Explorar", "explorar"), ("Fazer", "fazer"), ("Biblioteca", "biblioteca"), ("Perfil", "perfil"), ("Início", "")]:
            nav.get_by_role("link", name=label).click(); expect(pg).to_have_url(f"{BASE}/{path + '/' if path else ''}")
            expect(pg.locator("h1")).to_be_visible()
        assert list(local(pg)["interests"]) == ["xadrez"] and not local(pg)["items"], "sobrou dado antigo"
        assert not writes and not errs, (writes[:1], errs[:2])
        print("PASS", name)
    except Exception as e:
        fails.append(name); print("FAIL", name, "→", str(e).split("Call log")[0].strip()[:300])
    ctx.close()

with sync_playwright() as p:
    b = p.chromium.launch(channel="msedge")
    scenario(b, "sem conta", False)
    scenario(b, "com conta", True)
    scenario(b, "com conta, servidor de login fora do ar", True, "offline")
    scenario(b, "com conta, leitura da nuvem ainda em andamento", True, "slow")
    b.close()
sys.exit(1 if fails else 0)
