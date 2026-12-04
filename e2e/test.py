from playwright.sync_api import sync_playwright
import json, sys, re
BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:4173"
ok = []
def check(name, cond):
    ok.append((name, bool(cond))); print(("PASS " if cond else "FAIL ") + name, flush=True)

def ui_colors(pg):
    return pg.evaluate("""() => { const out = new Set();
      for (const el of document.querySelectorAll('body *')) { const r = el.getBoundingClientRect(); if (!r.width || !r.height || el.tagName === 'IMG') continue;
        const cs = getComputedStyle(el); for (const c of [cs.color, cs.backgroundColor, cs.borderTopColor]) out.add(c); }
      return [...out]; }""")
# superfícies da marca (globals.css): ardósia, cartão, cartão 2, creme, tinta
SURFACES = {(22, 20, 31), (33, 30, 45), (42, 38, 56), (246, 240, 228), (29, 24, 48)}
def palette_bad(colors):
    bad = []
    for c in colors:
        m = re.match(r"rgba?\(([\d.]+), ([\d.]+), ([\d.]+)(?:, ([\d.]+))?\)", c)
        if not m or float(m.group(4) or 1) == 0: continue
        r, g, b = (float(x) for x in m.groups()[:3])
        if (r, g, b) in SURFACES: continue
        if not ((abs(r-g) < 14 and abs(g-b) < 14) or (abs(r-138) < 6 and g < 8 and abs(b-252) < 6) or (abs(r-182) < 6 and abs(g-109) < 6 and abs(b-255) < 6) or (b > r > g and g < 30)): bad.append(c)
    return bad
def labels(pg): return pg.locator("main section[aria-label]").evaluate_all("els => els.map(e => e.getAttribute('aria-label'))")

with sync_playwright() as p:
    b = p.chromium.launch(channel="msedge")
    ctx = b.new_context(viewport={"width": 390, "height": 844}, accept_downloads=True)
    pg = ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))

    # ---------- onboarding ----------
    pg.goto(BASE + "/"); pg.wait_for_selector("text=exploring.")
    check("paleta da interface: roxo, branco e superfícies da marca", not palette_bad(ui_colors(pg)))
    pg.get_by_role("button", name="18+").click(); pg.get_by_role("button", name="Começar →").click()
    for n in ["Astronomia", "Minecraft", "Xadrez"]:
        pg.locator(f"button[aria-pressed]:has-text('{n}')").first.click()
    pg.get_by_role("button", name="Continuar (3) →").click()
    pg.get_by_role("button", name="Livros").click(); pg.get_by_role("button", name="Continuar →").click()
    pg.get_by_role("button", name="Ver meus kits").click()
    pg.wait_for_selector("text=Faça hoje, fora da tela"); pg.wait_for_load_state("networkidle")

    # ---------- home dividida por tipo ----------
    L = labels(pg)
    for t in ["Para ler", "Filmes", "Para jogar"]:
        check(f"home: seção '{t}'", t in L)
    check("home: livros antes de filmes (formato preferido)", "Para ler" in L and "Filmes" in L and L.index("Para ler") < L.index("Filmes"))
    imgs = pg.locator("section[aria-label='Filmes'] img")
    check(f"home: filmes com pôster ({imgs.count()})", imgs.count() >= 3)
    imgs.first.scroll_into_view_if_needed(); pg.wait_for_timeout(1500)
    check("pôster carrega de verdade", bool(imgs.first.evaluate("i => i.complete && i.naturalWidth")))

    # ---------- progresso em 1 toque + desfazer ----------
    card = pg.locator("section[aria-label='Para ler'] .rise").first
    card.get_by_role("button", name=re.compile("^Comecei")).click()
    check("toast de confirmação aparece", pg.locator("[role=status]:has-text('Lendo')").count() == 1)
    pg.locator("[role=status]").get_by_role("button", name="Desfazer").click()
    pg.wait_for_timeout(300)
    st = json.loads(pg.evaluate("localStorage.getItem('nerdout:v1')"))
    check("desfazer volta o estado", not any(v.get("status") for v in st["items"].values()))
    card = pg.locator("section[aria-label='Para ler'] .rise").first
    card.get_by_role("button", name=re.compile("^Comecei")).click()
    pg.wait_for_selector("section[aria-label='Em andamento']")
    pg.locator("section[aria-label='Em andamento']").get_by_role("button", name=re.compile("^Terminei")).first.click()
    st = json.loads(pg.evaluate("localStorage.getItem('nerdout:v1')"))
    check("Comecei → Terminei registra 'done' e o diário", any(v.get("status") == "done" for v in st["items"].values()) and len(st["log"]) >= 2)
    act = pg.locator("section[aria-label='Faça hoje, fora da tela'] .rise").first
    act.get_by_role("button", name="Fiz!").click()
    check("atividade: 'Fiz!' em 1 toque", any(v.get("status") == "done" and k.startswith("act-") for k, v in json.loads(pg.evaluate("localStorage.getItem('nerdout:v1')"))["items"].items()))

    # ---------- kit separado por tipo ----------
    pg.goto(BASE + "/interesse/astronomia/"); pg.wait_for_selector("h1:text('Astronomia')"); pg.wait_for_load_state("networkidle")
    L = labels(pg); print("   seções do kit Astronomia:", L)
    for t in ["Vídeos para começar", "Livros", "Filmes", "Séries e documentários", "Jogos", "Canais para seguir", "Mão na massa"]:
        check(f"kit: seção '{t}'", t in L)
    check("kit: vídeos específicos com miniatura", pg.locator("section[aria-label='Vídeos para começar'] img[src*='i.ytimg.com']").count() >= 2)
    check("kit: canal com nº de inscritos", pg.locator("section[aria-label='Canais para seguir'] >> text=/inscritos/").count() >= 1)
    check("kit: livros com capa", pg.locator("section[aria-label='Livros'] img").count() >= 2)

    # ---------- detalhe ----------
    pg.locator("section[aria-label='Filmes'] a[href*='/conteudo/']").first.click(); pg.wait_for_selector("section[aria-label='Seu progresso']")
    check("detalhe: sinopse", pg.locator("text=/^Sobre ·/").count() == 1)
    check("detalhe: classificação mostrada", pg.locator("text=/ClassInd|Indicação NerdOut/").count() >= 1)
    check("detalhe: link para a fonte", pg.locator("a[target=_blank]").count() >= 1)

    # ---------- fora da tela ----------
    pg.goto(BASE + "/fazer/"); pg.wait_for_selector("text=atividade(s)")
    n_all = pg.locator("main .rise").count()
    check(f"página Fazer: muitas atividades ({n_all})", n_all >= 150)
    pg.get_by_role("button", name="Grátis", exact=True).click()
    n_free = pg.locator("main .rise").count()
    check(f"filtro Grátis reduz ({n_free})", 0 < n_free < n_all)
    pg.get_by_role("button", name="Já fiz").click()
    check("filtro 'Já fiz' mostra a atividade feita", pg.locator("main .rise").count() == 1)

    # ---------- tema aberto ----------
    pg.goto(BASE + "/tema/?q=Tubarão"); pg.wait_for_selector("text=Puxe o fio", timeout=60000); pg.wait_for_load_state("networkidle")
    L = labels(pg); print("   seções do tema Tubarão:", L)
    check("tema aberto: leitura + livros + filmes separados", all(x in L for x in ["Comece pela leitura", "Livros", "Filmes"]))
    check("tema aberto: filme com pôster", pg.locator("section[aria-label='Filmes'] img").count() >= 1)
    check("tema aberto: kit da curadoria sugerido", pg.get_by_role("heading", name="Kit relacionado da curadoria").count() == 1)

    # ---------- biblioteca / perfil ----------
    pg.goto(BASE + "/biblioteca/"); pg.locator("h1").wait_for()
    pg.get_by_role("tab", name=re.compile("^Feitos")).click()
    check("biblioteca: feitos (livro + atividade)", pg.locator("main .rise").count() >= 2)
    pg.get_by_role("tab", name=re.compile("^Diário")).click()
    check("biblioteca: diário com datas", pg.locator("ol li").count() >= 3)
    pg.goto(BASE + "/perfil/"); pg.wait_for_selector("text=Seu progresso")
    check("perfil: contadores por tipo", pg.locator("text=Livros lidos").count() == 1 and pg.locator("text=Dias seguidos").count() == 1)
    check("paleta da interface no perfil", not palette_bad(ui_colors(pg)))

    # ---------- 11–12 anos ----------
    pg2 = b.new_context(viewport={"width": 390, "height": 844}).new_page()
    pg2.on("pageerror", lambda e: errs.append(str(e)))
    pg2.goto(BASE + "/"); pg2.get_by_role("button", name="11–12").click(); pg2.get_by_role("button", name="Começar →").click()
    check("11–12: interesse 13+ oculto (Filosofia)", pg2.locator("button[aria-pressed]:has-text('Filosofia')").count() == 0)
    pg2.locator("button[aria-pressed]:has-text('Império Romano')").click()
    pg2.get_by_role("button", name="Continuar (1) →").click(); pg2.get_by_role("button", name="Continuar →").click()
    pg2.get_by_role("button", name="Ver meus kits").click(); pg2.wait_for_selector("text=Faça hoje")
    pg2.goto(BASE + "/interesse/imperio-romano/"); pg2.wait_for_selector("h1"); pg2.wait_for_load_state("networkidle")
    check("11–12: Gladiador oculto", pg2.locator("h3:text-is('Gladiador')").count() == 0)
    check("11–12: filme sem classificação confirmada não aparece", pg2.locator("section[aria-label='Filmes'] h3:has-text('Asterix')").count() == 0)
    check("11–12: canais e vídeos externos não revisados não aparecem", pg2.locator("section[aria-label='Canais para seguir'], section[aria-label='Vídeos para começar']").count() == 0)

    check("sem erros de JavaScript", not errs); print(errs[:5])
    b.close()
print(f"\n{sum(c for _, c in ok)}/{len(ok)} passaram")
sys.exit(0 if all(c for _, c in ok) else 1)
