from playwright.sync_api import sync_playwright
import json, sys
BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:4173"
ok = []
def check(name, cond):
    ok.append((name, bool(cond))); print(("PASS " if cond else "FAIL ") + name)

def css_colors(pg):
    """todas as cores visíveis da página (texto, fundo, borda) — para garantir a paleta preto/branco/roxo"""
    return pg.evaluate("""() => {
      const out = new Set();
      for (const el of document.querySelectorAll('body *')) {
        const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue;
        const cs = getComputedStyle(el);
        for (const c of [cs.color, cs.backgroundColor, cs.borderTopColor]) out.add(c);
      }
      return [...out];
    }""")

def palette_ok(colors):
    import re
    bad = []
    for c in colors:
        m = re.match(r"rgba?\(([\d.]+), ([\d.]+), ([\d.]+)(?:, ([\d.]+))?\)", c)
        if not m: continue
        r, g, b = (float(x) for x in m.groups()[:3]); a = float(m.group(4) or 1)
        if a == 0: continue
        neutral = abs(r - g) < 14 and abs(g - b) < 14          # preto/branco/cinzas (branco translúcido)
        roxo = abs(r - 138) < 6 and g < 8 and abs(b - 252) < 6  # #8A02FC
        roxo_escuro = b > r > g and g < 30                      # roxo sobre preto (opacidade)
        if not (neutral or roxo or roxo_escuro): bad.append(c)
    return bad

with sync_playwright() as p:
    b = p.chromium.launch(channel="msedge")
    ctx = b.new_context(viewport={"width": 390, "height": 844}, accept_downloads=True)
    pg = ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.on("console", lambda m: m.type == "error" and errs.append(m.text))

    # ---------- onboarding ----------
    pg.goto(BASE + "/"); pg.wait_for_selector("text=exploring.")
    check("paleta só preto/branco/roxo (boas-vindas)", not palette_ok(css_colors(pg)))
    check("Começar desabilitado sem idade", pg.get_by_role("button", name="Começar →").is_disabled())
    pg.get_by_role("button", name="18+").click(); pg.get_by_role("button", name="Começar →").click()
    pg.fill("input[aria-label='Digite um assunto']", "vikings")
    check("sinônimo 'vikings' sugere Mitologia nórdica", pg.locator("div.border-2 button:has-text('Mitologia nórdica')").count() > 0)
    pg.get_by_text("como tema aberto").click()
    pg.wait_for_selector("text=✓ Vikings", timeout=20000)
    check("tema aberto resolvido na Wikipedia (Vikings)", True)
    for n in ["Astronomia", "Minecraft"]:
        pg.locator(f"button[aria-pressed]:has-text('{n}')").first.click()
    pg.get_by_role("button", name="Continuar (3) →").click()
    pg.get_by_role("button", name="Livros").click(); pg.get_by_role("button", name="Continuar →").click()
    pg.get_by_role("button", name="30 min a 1 h").click(); pg.get_by_role("button", name="Ver meus kits").click()
    pg.wait_for_selector("text=Para você"); pg.wait_for_load_state("networkidle")

    # ---------- home ----------
    check("home: motivo da recomendação", pg.locator("text=Porque você curte").count() > 0)
    check("home: seção fora da tela", pg.locator("h2:text('Faça fora da tela')").count() == 1)
    check("home: fim explícito (sem feed infinito)", pg.locator("text=O NerdOut funciona melhor fechado").count() == 1)
    check("home: tema aberto seguido aparece", pg.locator("a[href*='tema/?q=Vikings']").count() > 0)
    first = pg.locator("main section:has(h2:text('Para você')) a").first.inner_text().lower()
    check("home: livro (formato preferido) primeiro", "livro" in first)
    check("paleta só preto/branco/roxo (home)", not palette_ok(css_colors(pg)))

    # ---------- kit curado + detalhe ----------
    pg.goto(BASE + "/interesse/astronomia/"); pg.wait_for_selector("h1:text('Astronomia')")
    check("kit: Comece/Aprofunde/Fora da tela", all(pg.locator(f"h2:text('{t}')").count() for t in ["Comece", "Aprofunde", "Faça fora da tela"]))
    pg.locator("a[href*='/conteudo/ol-']").first.click(); pg.wait_for_selector("text=Onde isso está para você?")
    title = pg.locator("h1").text_content().strip()
    check("detalhe: link real da Open Library", pg.locator("a[target=_blank]").get_attribute("href").startswith("https://openlibrary.org/"))
    pg.get_by_role("button", name="Concluí").click(); pg.get_by_role("button", name="Curti", exact=True).click()
    pg.go_back(); pg.wait_for_selector("text=1 de")
    check("kit: progresso atualiza", pg.locator("text=1 de").count() > 0)

    # ---------- não me interessa ----------
    pg.goto(BASE + "/"); pg.wait_for_load_state("networkidle"); pg.wait_for_selector("text=Para você")
    a = pg.locator("main section:has(h2:text('Para você')) a").first
    href = a.get_attribute("href"); a.click(); pg.wait_for_selector("text=Não me interessa")
    pg.get_by_text("Não me interessa").click()
    pg.goto(BASE + "/"); pg.wait_for_load_state("networkidle"); pg.wait_for_selector("text=Para você")
    check("'Não me interessa' remove das recomendações", pg.locator(f"main section:has(h2:text('Para você')) a[href='{href}']").count() == 0)

    # ---------- tema aberto (qualquer assunto) ----------
    pg.goto(BASE + "/tema/?q=" + "Fórmula 1"); pg.wait_for_selector("text=Puxe o fio", timeout=45000)
    check("tema 'Fórmula 1': título resolvido", "FÓRMULA 1" in pg.locator("h1").inner_text().upper())
    n_items = pg.locator("main section .brut").count()
    check(f"tema 'Fórmula 1': kit com conteúdos ({n_items})", n_items >= 5)
    check("tema: verbete da Wikipedia com link real", pg.locator("a[href^='https://pt.wikipedia.org/wiki/']").count() > 0)
    check("tema: temas relacionados para puxar o fio", pg.locator("h2:text('Puxe o fio') ~ * a, section:has(h2:text('Puxe o fio')) a").count() >= 3)
    book = pg.locator("section:has(h2:text('Aprofunde')) .brut").first
    book_title = book.locator("h3").inner_text()
    book.get_by_role("button", name="Salvar").click()
    pg.get_by_role("button", name="+ Seguir este tema").click()
    check("tema: seguir funciona", pg.get_by_role("button", name="✓ Nos meus temas").count() == 1)
    rel = pg.locator("section:has(h2:text('Puxe o fio')) a").first
    rel_title = rel.locator("p.display").text_content(); rel.click()
    try:
        pg.wait_for_function("() => { const h = document.querySelector('h1'); return h && h.textContent.trim().toUpperCase() !== 'FÓRMULA 1' && document.body.innerText.includes('PUXE O FIO'); }", timeout=45000)
        moved = True
    except Exception:
        moved = False
    check(f"puxar o fio abre outro tema ({rel_title} → {pg.locator('h1').text_content()})", moved)
    pg.goto(BASE + "/tema/?q=asdkjqwhezxqqq"); pg.wait_for_selector("text=Nada encontrado", timeout=30000)
    check("tema inexistente mostra estado vazio", True)

    # ---------- biblioteca / persistência ----------
    pg.goto(BASE + "/biblioteca/"); pg.wait_for_selector("text=Salvos")
    check("biblioteca: item de tema aberto salvo", pg.get_by_role("heading", name=book_title, exact=True).count() == 1)
    pg.get_by_role("tab", name="Feitos 01").click()
    check("biblioteca: concluído", pg.get_by_role("heading", name=title, exact=True).count() == 1)
    check("biblioteca: ocultados listados", pg.locator("text=Ocultados por você (1)").count() == 1)
    pg.get_by_role("tab", name="Histórico").click()
    check("histórico inclui temas abertos", pg.locator("a:has-text('Fórmula 1')").count() > 0)

    # ---------- explorar ----------
    pg.goto(BASE + "/explorar/"); pg.wait_for_selector("text=Temas para puxar o fio")
    check("explorar: temas abertos sugeridos (54)", pg.locator("a[href*='/tema/?q=']").count() >= 50)
    pg.fill("input[aria-label='Filtrar kits']", "python")
    check("explorar: filtro acha kit Programação", pg.locator("a[href*='/interesse/programacao/']").count() > 0)
    pg.fill("input[aria-label='Explorar um assunto']", "origami"); pg.get_by_role("button", name="Ir →").click()
    pg.wait_for_selector("text=Puxe o fio", timeout=45000)
    check("busca livre leva ao tema", "ORIG" in pg.locator("h1").inner_text().upper())

    # ---------- perfil ----------
    pg.goto(BASE + "/perfil/"); pg.wait_for_selector("text=Seu progresso")
    check("métrica 'descobertas iniciadas' = 001", pg.locator(".brut-roxo p.display").first.inner_text() == "001")
    with pg.expect_download() as d: pg.get_by_role("button", name="Baixar meus dados").click()
    data = json.load(open(d.value.path(), encoding="utf-8"))
    check("exportação contém interesses e temas", "astronomia" in data["interests"] and "Vikings" in data["topics"])
    check("paleta só preto/branco/roxo (perfil)", not palette_ok(css_colors(pg)))
    pg.get_by_role("button", name="Apagar tudo e recomeçar").click(); pg.get_by_role("button", name="Confirmar: apagar todos os meus dados").click()
    pg.goto(BASE + "/"); check("apagar dados volta ao onboarding", pg.locator("text=exploring.").count() == 1)

    # ---------- 11–12 anos ----------
    pg2 = b.new_context(viewport={"width": 390, "height": 844}).new_page()
    pg2.goto(BASE + "/"); pg2.get_by_role("button", name="11–12").click(); pg2.get_by_role("button", name="Começar →").click()
    check("11–12: interesses 13+ ocultos (Filosofia)", pg2.locator("button[aria-pressed]:has-text('Filosofia')").count() == 0)
    pg2.locator("button[aria-pressed]:has-text('Império Romano')").click()
    pg2.get_by_role("button", name="Continuar (1) →").click(); pg2.get_by_role("button", name="Continuar →").click()
    pg2.get_by_role("button", name="Ver meus kits").click(); pg2.wait_for_selector("text=Para você")
    pg2.goto(BASE + "/interesse/imperio-romano/"); pg2.wait_for_selector("h1")
    check("11–12: Gladiador oculto", pg2.locator("text=Gladiador").count() == 0)
    pg2.goto(BASE + "/conteudo/wd-q128518/")
    check("11–12: acesso direto ao Gladiador bloqueado", pg2.locator("text=não está disponível para a sua faixa").count() == 1)
    pg2.goto(BASE + "/tema/?q=Tubarão"); pg2.wait_for_selector("text=Puxe o fio", timeout=45000)
    check("11–12: filme 'Tubarão' (14 anos) oculto no tema aberto", pg2.locator("h3:text-is('Tubarão')").count() == 0)

    real_errs = [e for e in errs if "Failed to load resource" not in e]
    check("sem erros de JavaScript", not real_errs); print(real_errs[:5])
    b.close()
print(f"\n{sum(c for _, c in ok)}/{len(ok)} passaram")
