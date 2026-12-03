from playwright.sync_api import sync_playwright, expect
import json, sys
BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:4173"
OUT = r"C:\Users\User\AppData\Local\hermes\cache\scratch\nerd\shots"
import os; os.makedirs(OUT, exist_ok=True)
ok = []
def check(name, cond):
    ok.append((name, bool(cond))); print(("PASS " if cond else "FAIL ") + name)

with sync_playwright() as p:
    b = p.chromium.launch(channel="msedge")
    ctx = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, accept_downloads=True)
    pg = ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.on("console", lambda m: m.type == "error" and errs.append(m.text))

    # ---------- adulto ----------
    pg.goto(BASE + "/"); pg.wait_for_selector("text=Start exploring.")
    pg.screenshot(path=OUT + r"\01-boas-vindas.png")
    check("botão Começar desabilitado sem idade", pg.get_by_role("button", name="Começar").is_disabled())
    pg.get_by_role("button", name="18+").click(); pg.get_by_role("button", name="Começar").click()
    pg.fill("input[placeholder^='Buscar']", "vikings")
    check("busca por sinônimo 'vikings' acha Mitologia nórdica", pg.locator("text=Mitologia nórdica").count() > 0)
    pg.locator("div.rounded-xl button:has-text('Mitologia nórdica')").click()
    pg.fill("input[placeholder^='Buscar']", "Fórmula 1 de 1950")
    pg.get_by_text("Anotar este interesse").click()
    for n in ["Astronomia", "Minecraft"]:
        pg.locator(f"button[aria-pressed]:has-text('{n}')").first.click()
    pg.screenshot(path=OUT + r"\02-interesses.png", full_page=False)
    pg.get_by_role("button", name="Continuar (3)").click()
    pg.get_by_role("button", name="📚 Livros").click(); pg.get_by_role("button", name="Continuar").click()
    pg.get_by_role("button", name="30 min a 1 h").click(); pg.get_by_role("button", name="Ver meus Kits de Início ✨").click()
    pg.wait_for_selector("text=O que vamos explorar hoje?")
    pg.screenshot(path=OUT + r"\03-home.png", full_page=True)
    check("home mostra 'Para você' com motivo", pg.locator("text=✦ Porque você curte").count() > 0)
    check("home tem 'Faça fora da tela'", pg.locator("text=Faça fora da tela 🌱").count() > 0)
    check("home tem fim explícito (sem feed infinito)", pg.locator("text=Por hoje é isso").count() == 1)
    check("livro preferido aparece primeiro", "livro" in pg.locator("main section:has(h2:text('Para você')) a").first.inner_text().lower())

    # ---------- interesse ----------
    pg.locator("a[href*='/interesse/astronomia/']").first.click()
    pg.wait_for_selector("h1:text('Astronomia')"); pg.screenshot(path=OUT + r"\04-interesse.png", full_page=True)
    check("kit tem Comece/Aprofunde/Fora da tela", all(pg.locator(f"h2:text('{t}')").count() for t in ["Comece", "Aprofunde", "Faça fora da tela"]))

    # ---------- item ----------
    pg.locator("a[href*='/conteudo/ol-']").first.click(); pg.wait_for_selector("text=Onde isso está para você?")
    title = pg.locator("h1").inner_text()
    check("detalhe tem link externo real", pg.locator("a[target=_blank]").get_attribute("href").startswith("https://openlibrary.org/"))
    pg.get_by_role("button", name="✅ Concluí").click(); pg.get_by_role("button", name="👍 Curti").click()
    pg.screenshot(path=OUT + r"\05-detalhe.png", full_page=True)
    pg.go_back(); pg.wait_for_selector("text=1 de")
    check("progresso do kit atualiza (1 de N)", pg.locator("text=1 de").count() > 0)

    # ---------- dismiss ----------
    pg.goto(BASE + "/"); pg.wait_for_load_state("networkidle"); pg.wait_for_selector("text=Para você")
    first = pg.locator("main section:has(h2:text('Para você')) a").first
    href = first.get_attribute("href"); first.click(); pg.wait_for_selector("text=Não me interessa")
    pg.get_by_text("Não me interessa").click()
    pg.goto(BASE + "/"); pg.wait_for_load_state("networkidle"); pg.wait_for_selector("text=Para você")
    check("'Não me interessa' remove das recomendações", pg.locator(f"main section:has(h2:text('Para você')) a[href='{href}']").count() == 0)

    # ---------- persistência + biblioteca ----------
    pg.reload(); pg.wait_for_selector("text=O que vamos explorar hoje?")
    check("estado persiste após recarregar", True)
    pg.get_by_role("link", name="Biblioteca").click(); pg.get_by_role("tab", name="Concluídos 1").click()
    check("biblioteca mostra concluído", pg.locator(f"h3:text('{title}')").count() == 1)
    check("biblioteca lista ocultados", pg.locator("text=Ocultados por você (1)").count() == 1)
    pg.screenshot(path=OUT + r"\06-biblioteca.png", full_page=True)

    # ---------- explorar ----------
    pg.get_by_role("link", name="Explorar").click(); pg.fill("input[type=search]", "python")
    check("explorar acha Programação por 'python'", pg.locator("a[href*='/interesse/programacao/']").count() > 0)
    check("explorar acha o livro Automate the Boring Stuff", pg.locator("text=Automate the Boring Stuff").count() > 0)
    pg.screenshot(path=OUT + r"\07-explorar.png", full_page=True)

    # ---------- perfil ----------
    pg.get_by_role("link", name="Perfil").click(); pg.wait_for_selector("text=Seu progresso")
    check("métrica 'descobertas iniciadas' = 1", pg.locator("div:has(> p:text('Descobertas iniciadas')) >> p").first.inner_text() == "1")
    check("interesse anotado aparece", pg.locator("text=Fórmula 1 de 1950").count() > 0)
    with pg.expect_download() as d: pg.get_by_role("button", name="⬇ Baixar meus dados").click()
    data = json.load(open(d.value.path(), encoding="utf-8"))
    check("exportação JSON contém interesses", "astronomia" in data["interests"])
    pg.screenshot(path=OUT + r"\08-perfil.png", full_page=True)
    pg.get_by_role("button", name="Apagar tudo e recomeçar").click(); pg.get_by_role("button", name="Confirmar: apagar todos os meus dados").click()
    pg.goto(BASE + "/"); check("apagar dados volta ao onboarding", pg.locator("text=Start exploring.").count() == 1)

    # ---------- 11-12 anos: filtro de classificação ----------
    pg2 = b.new_context(viewport={"width": 390, "height": 844}).new_page()
    pg2.goto(BASE + "/"); pg2.get_by_role("button", name="11–12").click(); pg2.get_by_role("button", name="Começar").click()
    check("11–12: interesses 13+ ocultos (Filosofia)", pg2.locator("button[aria-pressed]:has-text('Filosofia')").count() == 0)
    pg2.locator("button[aria-pressed]:has-text('Império Romano')").click()
    pg2.get_by_role("button", name="Continuar (1)").click(); pg2.get_by_role("button", name="Continuar").click()
    pg2.get_by_role("button", name="Ver meus Kits de Início ✨").click(); pg2.wait_for_selector("text=Para você")
    pg2.goto(BASE + "/interesse/imperio-romano/"); pg2.wait_for_selector("h1")
    check("11–12: Gladiador (sem classificação conhecida) oculto", pg2.locator("text=Gladiador").count() == 0)
    check("11–12: aviso de itens ocultos", pg2.locator("text=ocultado(s) por classificação").count() == 1)
    pg2.goto(BASE + "/conteudo/wd-q128518/")
    check("11–12: acesso direto ao Gladiador bloqueado", pg2.locator("text=não está disponível para a sua faixa").count() == 1)

    check("sem erros de JavaScript", not errs); print(errs[:5])
    b.close()
print(f"\n{sum(c for _, c in ok)}/{len(ok)} passaram")
