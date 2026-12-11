import sys
from playwright.sync_api import sync_playwright

base = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:4173'
with sync_playwright() as p:
    browser = p.chromium.launch(channel='msedge')
    page = browser.new_page(viewport={'width': 1800, 'height': 1000}, reduced_motion='no-preference')
    page.goto(base + '/')
    tape = page.locator('.tape-track').first
    assert tape.evaluate('(el) => el.getAnimations().some(a => a.playState === "running")')
    first = tape.evaluate('(el) => getComputedStyle(el).transform')
    page.wait_for_timeout(500)
    assert first != tape.evaluate('(el) => getComputedStyle(el).transform'), 'A faixa não se move'
    assert tape.evaluate('(el) => el.children.length === 2 && el.firstElementChild.offsetWidth >= el.closest(".tape").clientWidth'), 'Loop sem dois segmentos completos'
    page.get_by_role('button', name='Pausar faixa').first.click()
    assert tape.evaluate('(el) => getComputedStyle(el).animationPlayState') == 'paused'
    page.emulate_media(reduced_motion='reduce')
    assert tape.evaluate('(el) => getComputedStyle(el).animationName') == 'none'
    page.goto(base + '/tema/?q=Tafonomia')
    page.get_by_role('heading', name='Tafonomia', exact=True).wait_for(timeout=60000)
    assert not page.locator('main a[href*="/interesse/inteligencia-artificial/"]').count(), 'Tafonomia puxou IA'
    assert not page.locator('main a[href*="/conteudo/yv-"]').count(), 'O tema herdou vídeos não verificados'
    assert page.locator('main a[href*="/interesse/paleontologia/"]').count(), 'Faltou a ponte editorial'
    assert page.get_by_text('Kit relacionado da curadoria').is_visible()
    # o kit de IA é 13+: sem idade informada ele fica oculto de propósito
    page.evaluate("localStorage.setItem('nerdout:v1', JSON.stringify({v: 1, onboardedAt: 1, ageBand: '18+', interests: {}, items: {}}))")
    page.goto(base + '/tema/?q=Intelig%C3%AAncia%20artificial')
    page.get_by_role('heading', name='Inteligência artificial', exact=True).wait_for(timeout=60000)
    assert page.locator('main a[href*="/interesse/inteligencia-artificial/"]').count(), 'Kit exato de IA sumiu'
    assert page.locator('main a[href*="/conteudo/yv-"]').count(), 'Kit exato perdeu os vídeos'
    browser.close()
print('OK: movimento, pausa, movimento reduzido, Tafonomia e IA.')
