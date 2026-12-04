import json,sys,tempfile,os
from playwright.sync_api import sync_playwright,expect
base=sys.argv[1].rstrip('/') if len(sys.argv)>1 else 'http://127.0.0.1:4173'
state={'v':1,'onboardedAt':1,'ageBand':'18+','interests':{'educacao':1},'items':{},'log':[]}
with sync_playwright() as p:
 b=p.chromium.launch(channel='msedge');page=b.new_page()
 page.add_init_script('if(!localStorage.getItem("nerdout:v1"))localStorage.setItem("nerdout:v1",'+json.dumps(json.dumps(state))+')')
 page.goto(base+'/fazer/')
 page.get_by_label('Tempo disponível').select_option('20')
 page.get_by_label('Materiais disponíveis').fill('papel')
 page.get_by_label('Buscar atividades').fill('três quadros')
 page.get_by_text('Ver ideia',exact=True).first.click()
 expect(page.get_by_role('link',name='Ficha sem tela').first).to_be_visible()
 page.get_by_role('link',name='Ficha sem tela').first.click()
 expect(page.get_by_role('button',name='Imprimir ficha')).to_be_visible()
 page.goto(base+'/perfil/')
 path=os.path.join(os.environ.get('TMPDIR','.'),'nerdout-test-backup.json')
 with open(path,'w',encoding='utf8')as f:json.dump(state,f)
 page.get_by_label('Restaurar backup JSON').set_input_files(path)
 expect(page.get_by_role('button',name='Confirmar restauração')).to_be_visible()
 page.get_by_role('button',name='Confirmar restauração').click()
 expect(page.get_by_text('Backup restaurado neste aparelho.')).to_be_visible()
 page.goto(base+'/planos/');expect(page.get_by_role('heading',name='NerdOut Premium')).to_be_visible()
 page.goto(base+'/entrar/');expect(page.get_by_role('heading',name='Entrar')).to_be_visible();expect(page.get_by_label('Senha')).to_be_visible()
 b.close()
print('OK: filtros combinados, ficha, backup e estados honestos de planos/login.')
