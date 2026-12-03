from playwright.sync_api import sync_playwright
BASE = "https://maximus-flach.github.io/nerdout"
OUT = r"C:\Users\User\AppData\Local\hermes\cache\scratch\nerd\shots"
with sync_playwright() as p:
    b = p.chromium.launch(channel="msedge")
    pg = b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2)
    pg.goto(BASE + "/"); pg.wait_for_load_state("networkidle")
    pg.screenshot(path=OUT + r"\live-01.png")
    pg.get_by_role("button", name="16–17").click(); pg.get_by_role("button", name="Começar").click()
    for n in ["Astronomia", "Minecraft", "Xadrez"]: pg.locator(f"button[aria-pressed]:has-text('{n}')").first.click()
    pg.get_by_role("button", name="Continuar (3)").click(); pg.get_by_role("button", name="Continuar").click()
    pg.get_by_role("button", name="Ver meus Kits de Início ✨").click()
    pg.wait_for_selector("text=Para você"); pg.wait_for_load_state("networkidle"); pg.wait_for_timeout(800)
    pg.screenshot(path=OUT + r"\live-02-home.png")
    pg.goto(BASE + "/interesse/xadrez/"); pg.wait_for_load_state("networkidle"); pg.wait_for_timeout(800)
    pg.screenshot(path=OUT + r"\live-03-kit.png")
    sw = pg.evaluate("navigator.serviceWorker.getRegistration().then(r => !!r)")
    print("service worker ativo:", sw)
    b.close()
