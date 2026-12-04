"""Checklist legal/acessibilidade: páginas legais, aviso, rodapé, teclado, axe-core (WCAG AA), sem iframes/rastreadores."""
import sys,urllib.request
from playwright.sync_api import sync_playwright,expect
base=(sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:4173').rstrip('/')
AXE=urllib.request.urlopen('https://cdnjs.cloudflare.com/ajax/libs/axe-core/4.10.2/axe.min.js').read().decode()
TRACKERS=('google-analytics','googletagmanager','facebook.net','doubleclick','hotjar','clarity.ms','plausible','segment.')
fails=[]
with sync_playwright() as p:
    b=p.chromium.launch(channel='msedge');ctx=b.new_context(viewport={'width':390,'height':844});page=ctx.new_page()
    reqs=[];page.on('request',lambda r:reqs.append(r.url))
    page.goto(base+'/')
    notice=page.get_by_role('complementary',name='Aviso de armazenamento');expect(notice).to_be_visible()
    for slug,title in [('privacidade','Política de privacidade'),('termos','Termos de uso'),('cookies','Política de cookies'),('reembolso','Política de reembolso'),('acessibilidade','Acessibilidade'),('sobre','Sobre e créditos')]:
        page.goto(f'{base}/legal/{slug}/');expect(page.get_by_role('heading',level=1)).to_contain_text(title.split(' e ')[0])
    page.goto(base+'/');page.get_by_role('navigation',name='Informações legais').get_by_role('link',name='Termos de uso').click()
    expect(page).to_have_url(base+'/legal/termos/')
    page.goto(base+'/');notice.get_by_role('button',name='Entendi').click();expect(notice).to_have_count(0)
    page.reload();expect(page.get_by_role('complementary',name='Aviso de armazenamento')).to_have_count(0)
    # formulário pelo teclado
    page.goto(base+'/entrar/')
    page.get_by_role('tab',name='Criar conta').focus();page.keyboard.press('Enter')
    page.get_by_role('textbox',name='E-mail').focus();page.keyboard.type('x@example.com');page.keyboard.press('Tab');page.keyboard.type('Senha-1234')
    page.keyboard.press('Tab');assert page.evaluate("document.activeElement.tagName")=='SELECT','idade não alcançável por Tab'
    page.keyboard.press('Tab');assert page.evaluate("document.activeElement.type")=='checkbox','aceite não alcançável por Tab'
    # axe-core
    for path in ['/','/explorar/','/fazer/','/biblioteca/','/perfil/','/entrar/','/planos/','/mapa/','/legal/privacidade/','/guia/','/interesse/astronomia/']:
        page.goto(base+path);page.wait_for_timeout(1200);page.add_script_tag(content=AXE)
        res=page.evaluate("async()=>{const r=await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}});return r.violations.map(v=>v.id+' x'+v.nodes.length+' '+v.nodes.slice(0,2).map(n=>n.target.join(' ')).join(' | '))}")
        if res: fails.append(f'{path}: {res}')
        if page.locator('iframe').count(): fails.append(f'{path}: iframe de terceiro')
    tr=[u for u in reqs if any(t in u for t in TRACKERS)]
    if tr: fails.append('rastreadores: '+str(tr[:3]))
    b.close()
print('\n'.join(fails) if fails else 'OK: 6 documentos legais, aviso, rodapé, teclado, WCAG AA (axe) em 11 telas, sem iframes nem rastreadores.')
sys.exit(1 if fails else 0)
