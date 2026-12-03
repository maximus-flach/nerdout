import sys
from playwright.sync_api import sync_playwright, expect

base = sys.argv[1].rstrip('/') if len(sys.argv) > 1 else 'http://localhost:4173'
with sync_playwright() as p:
    browser = p.chromium.launch(channel='msedge')
    for width in (360, 820, 1366):
        page = browser.new_page(viewport={'width': width, 'height': 900}, reduced_motion='reduce')
        page.goto(base + '/')
        track = page.locator('.tape-track').first
        track.wait_for()
        assert track.evaluate('(el) => getComputedStyle(el).animationName') == 'none'
        page.get_by_role('button', name='Animar faixa').first.click()
        page.wait_for_function("document.querySelector('.tape-track').getAnimations().some(a => a.playState === 'running')")
        page.get_by_role('button', name='Pausar faixa').first.click()
        assert track.evaluate('(el) => getComputedStyle(el).animationName') == 'none'
        page.close()
    page = browser.new_page(viewport={'width': 390, 'height': 844})
    page.goto(base + '/guia/')
    page.get_by_label('O que despertou').fill('Como os seres vivos viram fósseis?')
    page.get_by_label('O que quer fazer agora?').select_option('activity')
    page.get_by_role('button', name='Buscar com IA').click()
    expect(page.locator('main a[href*="/interesse/paleontologia/"]')).to_be_visible(timeout=120000)
    assert page.locator('main a[href*="/interesse/"]').count() == 1
    page.get_by_role('button', name='Não tem a ver').click()
    expect(page.get_by_text('Sugestão ocultada no guia neste aparelho.', exact=False)).to_be_visible()
    assert page.locator('main a[href*="/interesse/paleontologia/"]').count() == 0
    stored = page.evaluate('localStorage.getItem("nerdout:v1")')
    assert 'paleontologia' in stored and 'seres vivos' not in stored
    print('OK: inferência real e faixa em 360, 820 e 1366 px com movimento reduzido.')
    browser.close()
