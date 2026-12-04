"""Conta visível, sem planos/preços, mapa navegável, kit visual, tocha e patentes, 360/820/1366 sem vazamento.
O Supabase é simulado: nenhuma chamada sai para o serviço real."""
import json, os, re, sys, time
from playwright.sync_api import sync_playwright, expect
BASE = (sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:4173").rstrip("/")
OUT = os.path.join(os.environ.get("TMPDIR") or os.environ.get("TEMP", "."), "nerd", "experience"); os.makedirs(OUT, exist_ok=True)
CAT = json.load(open(os.path.join(os.path.dirname(__file__), "..", "src", "data", "catalog.json"), encoding="utf-8"))
INT = {i["slug"]: i for i in CAT["interests"]}; ITEM = {i["id"]: i for i in CAT["items"]}
DAY = 86400000; NOW = int(time.time() * 1000)
def state(**k): return {"v": 1, "onboardedAt": 1, "ageBand": "18+", "formats": [], "freeTime": None, "interests": {"astronomia": 1, "minecraft": 1, "xadrez": 1}, "requested": [], "items": {}, "history": [], "topics": {}, "topicHistory": [], "ext": {}, "log": [], **k}
USER = {"id": "00000000-0000-4000-8000-000000000001", "aud": "authenticated", "role": "authenticated", "email": "qa@example.com", "app_metadata": {}, "user_metadata": {}, "created_at": "2026-01-01T00:00:00Z"}
SESSION = {"access_token": "a.b.c", "refresh_token": "r", "token_type": "bearer", "expires_in": 36000, "expires_at": int(time.time()) + 36000, "user": USER}
fails = []; errs = []

def page_for(b, st=None, session=False, width=390, height=844, cloud=None, **opts):
    ctx = b.new_context(viewport={"width": width, "height": height}, service_workers="block", **opts)
    init = "localStorage.setItem('nerdout:aviso','1');"
    if st: init += f"if(!localStorage.getItem('nerdout:v1'))localStorage.setItem('nerdout:v1',{json.dumps(json.dumps(st))});"
    if session: init += f"localStorage.setItem('nerdout:auth',{json.dumps(json.dumps(SESSION))});"
    ctx.add_init_script(init); pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
    H = {"access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*"}
    pg.route("**/*.supabase.co/**", lambda r: r.fulfill(status=200, headers=H, content_type="application/json", body=json.dumps([{"payload": cloud or st, "updated_at": "2026-01-01T00:00:00Z"}] if cloud or st else [])))
    return pg
def local(pg): return json.loads(pg.evaluate("localStorage.getItem('nerdout:v1')"))

def account(b):
    pg = page_for(b); pg.goto(BASE + "/")
    expect(pg.get_by_role("link", name="Entrar", exact=True)).to_be_in_viewport()
    expect(pg.get_by_role("link", name="Já tenho conta")).to_be_visible()
    pg.get_by_role("link", name="Entrar", exact=True).click(); expect(pg.get_by_role("heading", name="Entrar")).to_be_visible()
    pg = page_for(b, state()); pg.goto(BASE + "/"); bar = pg.get_by_role("region", name="Conta")
    expect(bar.get_by_role("link", name="Entrar")).to_be_in_viewport(); expect(bar).to_contain_text("só neste aparelho")
    bar.get_by_role("link", name="Criar conta").click(); expect(pg.get_by_role("heading", name="Criar conta")).to_be_visible()
    pg = page_for(b, state(), session=True); pg.goto(BASE + "/"); bar = pg.get_by_role("region", name="Conta")
    expect(bar).to_contain_text("Conectado como qa@example.com"); expect(bar.get_by_role("link", name="Entrar")).to_have_count(0)
    pg = page_for(b, state(), session=True, cloud=state(interests={"lego": 1})); pg.goto(BASE + "/")
    expect(pg.get_by_role("region", name="Conta")).to_contain_text("Escolha qual biblioteca manter")
    pg = page_for(b, session=True); pg.goto(BASE + "/")
    expect(pg.get_by_role("link", name="Conta conectada: qa@example.com")).to_be_visible(); expect(pg.get_by_role("link", name="Já tenho conta")).to_have_count(0)

def free(b):
    pg = page_for(b, state())
    for path in ["/", "/perfil/", "/planos/", "/mapa/", "/trilha/?tema=astronomia", "/entrar/", "/legal/reembolso/", "/legal/termos/", "/legal/sobre/"]:
        pg.goto(BASE + path); pg.locator("h1").first.wait_for(); txt = pg.locator("body").inner_text()
        bad = re.findall(r"premium|freemium|assinatura|assinar|plano pago|planos|29,90|239,90|/m[êe]s", txt, re.I); assert not bad, (path, bad)
        assert pg.locator("a[href*='/planos']").count() == 0, path

def graph(b):
    pg = page_for(b, state(), width=1366, height=900); pg.goto(BASE + "/perfil/")
    pg.get_by_role("link", name="Mapa de interesses").click(); g = pg.get_by_role("navigation", name="Mapa de conexões")
    expect(g.locator("[data-node=center]")).to_contain_text("Astronomia")
    rel = INT["astronomia"]["related"]; ring = g.locator("a[data-node=ring]")
    assert [re.search("foco=(.+)", h).group(1) for h in ring.evaluate_all("e=>e.map(x=>x.getAttribute('href'))")] == rel[:4]
    expect(g.locator("line[data-edge=ring]")).to_have_count(4); assert g.locator("a[data-node=outer]:visible").count() >= 4
    assert g.locator("img").count() >= 5
    srcs = g.locator("img").evaluate_all("e=>e.map(x=>x.getAttribute('src'))"); assert len(srcs) == len(set(srcs)), "capa repetida no mapa"
    # nenhum nó cobre outro
    boxes = [n.bounding_box() for n in g.locator("[data-node]:visible").all()]
    hit = [(i, j) for i, a in enumerate(boxes) for j, c in enumerate(boxes) if i < j and a["x"] < c["x"] + c["width"] and c["x"] < a["x"] + a["width"] and a["y"] < c["y"] + c["height"] and c["y"] < a["y"] + a["height"]]
    assert not hit, f"nós sobrepostos {hit}"
    ring.nth(1).focus(); pg.keyboard.press("Enter"); name = INT[rel[1]]["name"]
    expect(pg).to_have_url(re.compile("foco=" + rel[1])); expect(g.locator("[data-node=center]")).to_contain_text(name)
    expect(pg.get_by_role("heading", name=name, level=2)).to_be_focused()
    pg.go_back(); expect(g.locator("[data-node=center]")).to_contain_text("Astronomia")
    pg.get_by_role("link", name="Abrir kit").click(); expect(pg).to_have_url(BASE + "/interesse/astronomia/")
    # 11–12 anos: nenhum nó de tema 13+, nem pelo endereço, nem imagem não liberada
    kid = page_for(b, state(ageBand="11-12", interests={"egito-antigo": 1}))
    for slug in ["psicanalise", "historia-brasil", "corpo-humano", "programacao"]:
        kid.goto(f"{BASE}/mapa/?foco={slug}"); kid.locator("[data-node=center]").wait_for()
        for h in kid.locator("main a[href*='foco='], main a[href*='/interesse/']").evaluate_all("e=>e.map(x=>x.getAttribute('href'))"):
            s = re.search(r"(?:foco=|interesse/)([\w-]+)", h).group(1); assert INT[s]["minAge"] <= 11, s
        assert kid.locator("main img[src*='ytimg'], main img[src*='ggpht']").count() == 0
    calm = page_for(b, state(), reduced_motion="reduce"); calm.goto(BASE + "/mapa/"); calm.locator(".map-node").first.wait_for()
    assert calm.evaluate("[...document.querySelectorAll('.map-node,.map-edge')].every(e=>getComputedStyle(e).animationName==='none')")

def kit(b):
    pg = page_for(b, state()); pg.goto(BASE + "/interesse/astronomia/"); hero = pg.get_by_role("group", name="Destaques do kit")
    expect(hero.locator("img")).to_have_count(4)
    known = {i["image"] for i in CAT["items"]}; assert set(hero.locator("img").evaluate_all("e=>e.map(x=>x.getAttribute('src'))")) <= known, "imagem fora do catálogo"
    steps = pg.get_by_role("region", name="Primeiros passos"); expect(steps.get_by_role("listitem")).to_have_count(3); expect(steps.locator("img")).to_have_count(3)
    for t in ["Vídeos para começar", "Livros", "Filmes", "Séries e documentários", "Jogos", "Canais para seguir", "Mão na massa"]: expect(pg.get_by_role("region", name=t, exact=True)).to_have_count(1)
    kid = page_for(b, state(ageBand="11-12")); kid.goto(BASE + "/interesse/imperio-romano/"); kid.get_by_role("region", name="Primeiros passos").wait_for()
    for h in kid.locator("[aria-label='Destaques do kit'] a, [aria-label='Primeiros passos'] a[href*='/conteudo/']").evaluate_all("e=>e.map(x=>x.getAttribute('href'))"):
        it = ITEM[h.split("/")[-2]]; assert it["minAge"] <= 11 and it["kind"] != "channel" and not (it["kind"] in ("film", "series") and it.get("classind") is None), it["id"]

def torch(b):
    past = [{"id": f"x{i}", "status": "done", "at": NOW - (i + 1) * DAY} for i in range(2)]
    pg = page_for(b, state(log=past)); pg.goto(BASE + "/"); panel = pg.get_by_role("region", name="Disciplina"); live = pg.locator("div[role=status][aria-live=polite]")
    lit = panel.locator("svg[data-lit]"); expect(lit).to_have_attribute("data-lit", "false"); expect(panel).to_contain_text("Centelha"); expect(panel).to_contain_text("Falta 1 dia para Curioso")
    acts = pg.get_by_role("region", name="Faça hoje, fora da tela").locator(".rise"); first = acts.first
    for n in ["Vou fazer", "Comecei"]:
        first.get_by_role("button", name=n).click(); expect(live).to_contain_text("Desfazer"); expect(live.locator("svg")).to_have_count(0); expect(lit).to_have_attribute("data-lit", "false")
    pg.goto(BASE + "/interesse/xadrez/"); pg.locator("h1").wait_for(); pg.goto(BASE + "/"); expect(lit).to_have_attribute("data-lit", "false")
    first.get_by_role("button", name="Fiz!").click()
    expect(live).to_contain_text("Nova conquista: Curioso"); expect(live.locator(".torch-burst .torch-flame")).to_have_count(1)
    assert pg.evaluate("getComputedStyle(document.querySelector('.torch-burst .torch-flame')).animationIterationCount") == "1, 2"
    expect(lit).to_have_attribute("data-lit", "true"); expect(panel).to_contain_text("3 dias com algo feito")
    pg.wait_for_timeout(900); pg.screenshot(path=OUT + "/tocha.png")
    live.get_by_role("button", name="Desfazer").click(); expect(lit).to_have_attribute("data-lit", "false"); expect(panel).to_contain_text("2 dias com algo feito"); expect(panel).to_contain_text("Centelha")
    # duas no mesmo dia contam um dia; desmarcar cada uma devolve a patente
    pg.goto(BASE + "/fazer/"); cards = pg.locator("main .rise"); cards.first.wait_for(); ids = []
    for _ in range(2):
        cards.first.get_by_role("button", name="Fiz!").click(); ids.append(local(pg)["log"][0]["id"])
    expect(live).to_contain_text("Mais uma feita hoje"); expect(live).to_contain_text("3 dias")
    for i, want in zip(ids, ["3 dias", "2 dias"]):
        pg.goto(f"{BASE}/conteudo/{i}/"); pg.get_by_role("button", name="✓ Fiz!").click(); pg.goto(BASE + "/perfil/"); expect(panel).to_contain_text(want + " com algo feito")
    expect(panel).to_contain_text("não verifica")
    # avaliar antes de desfazer não pode prender a conquista
    prog = pg.get_by_role("region", name="Seu progresso")
    pg.goto(f"{BASE}/conteudo/{ids[0]}/"); prog.get_by_role("button", name="Fiz!").click(); pg.get_by_role("button", name="Curti", exact=True).click()
    live.get_by_role("button", name="Desfazer").click(); assert sum(e["status"] == "done" for e in local(pg)["log"]) == 2
    # reabrir um concluído e desfazer devolve a conclusão original
    prog.get_by_role("button", name="Fiz!").click(); prog.get_by_role("button", name=re.compile("^Comecei|^Fazendo")).click(); assert sum(e["status"] == "done" for e in local(pg)["log"]) == 2
    live.get_by_role("button", name="Desfazer").click(); assert sum(e["status"] == "done" for e in local(pg)["log"]) == 3
    calm = page_for(b, state(), reduced_motion="reduce"); calm.goto(BASE + "/fazer/"); calm.get_by_role("button", name="Fiz!").first.click(); calm.locator(".torch-burst").wait_for()
    assert calm.evaluate("[...document.querySelectorAll('.torch-flame,.torch-spark')].every(e=>getComputedStyle(e).animationName==='none')")
    expect(calm.locator("div[role=status][aria-live=polite]")).to_contain_text("Tocha acesa!")

def widths(b):
    bad = []
    for w, h in [(360, 740), (820, 1180), (1366, 768)]:
        for name, path, st in [("onboarding", "/", None), ("home", "/", state(log=[{"id": "x", "status": "done", "at": NOW}])), ("perfil", "/perfil/", state()), ("mapa", "/mapa/", state()), ("mapa-nome-longo", "/mapa/?foco=literatura-brasileira", state()), ("kit", "/interesse/astronomia/", state()), ("gratuito", "/planos/", state()), ("entrar", "/entrar/", state())]:
            pg = page_for(b, st, width=w, height=h); pg.goto(BASE + path); pg.locator("h1").first.wait_for()
            try: pg.wait_for_load_state("networkidle", timeout=8000)
            except Exception: pass
            pg.wait_for_timeout(900)
            over = pg.evaluate("""()=>{const v=document.documentElement.clientWidth;return [document.documentElement.scrollWidth-v,[...document.querySelectorAll('main *')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&(r.right>v+2||r.left<-2)&&!e.closest('.rail,.tape-wrap,.no-scrollbar,.sr-only,svg')}).map(e=>e.className).slice(0,3)]}""")
            if over[0] > 0 or over[1]: bad.append((w, name, over))
            pg.screenshot(path=f"{OUT}/{w}-{name}.png", full_page=name in ("perfil", "kit", "onboarding")); pg.context.close()
    assert not bad, bad

with sync_playwright() as p:
    b = p.chromium.launch(channel="msedge")
    for t in [account, free, graph, kit, torch, widths]:
        try: t(b); print("PASS", t.__name__, flush=True)
        except Exception as e: fails.append(t.__name__); print("FAIL", t.__name__, str(e)[:900], flush=True)
    b.close()
if errs: print("erros JS:", errs[:3])
print(OUT); sys.exit(1 if fails or errs else 0)
