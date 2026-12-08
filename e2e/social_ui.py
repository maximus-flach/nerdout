import sys
from playwright.sync_api import sync_playwright,expect
BASE=(sys.argv[1]if len(sys.argv)>1 else'http://127.0.0.1:4173').rstrip('/')
with sync_playwright()as p:
 b=p.chromium.launch(channel='msedge');page=b.new_page(viewport={'width':390,'height':844});errs=[];page.on('pageerror',lambda e:errs.append(str(e)))
 response=page.goto(BASE+'/comunidade/');assert response and response.status==200,'Comunidade route missing'
 expect(page.get_by_role('heading',name='Sua curiosidade, seu perfil.')).to_be_visible()
 expect(page.get_by_role('link',name='Entrar ou criar conta')).to_be_visible()
 page.get_by_role('button',name='Ranking',exact=True).click()
 expect(page.get_by_text('Simulação com bots — não são pessoas reais')).to_be_visible(timeout=15000)
 page.get_by_role('button',name='Buscar pessoas').click()
 page.get_by_label('Nome ou @').fill('nobody_expected_qa');page.get_by_role('button',name='Buscar',exact=True).click()
 expect(page.get_by_text('Nenhum perfil público encontrado.')).to_be_visible(timeout=15000)
 page.get_by_role('button',name='Mensagens',exact=True).click();expect(page.get_by_role('link',name='Entre para ver suas mensagens')).to_be_visible()
 assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2'),'Horizontal overflow'
 assert not errs,errs
 b.close()
print('PASS public beta UI, search, clearly labelled separate bots, no anonymous DMs, mobile width')
