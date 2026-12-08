"""Real Supabase end-to-end: signup in UI, edit profile, share library formats, then delete account."""
import sys,time,secrets,json
from playwright.sync_api import sync_playwright,expect
B=(sys.argv[1]if len(sys.argv)>1 else'http://127.0.0.1:4173').rstrip('/')
email=f'nerdout.profileui.qa.{time.time_ns()}@example.com';pw=secrets.token_urlsafe(18);handle='qa'+str(time.time_ns())[-12:]
state={'v':1,'onboardedAt':1,'ageBand':'18+','formats':['book'],'freeTime':None,'interests':{'astronomia':1},'requested':[],'items':{'ab-1287216052':{'status':'saved','updatedAt':1}},'history':[],'topics':{},'topicHistory':[],'ext':{},'log':[]}
with sync_playwright()as p:
 b=p.chromium.launch(channel='msedge');pg=b.new_page(viewport={'width':390,'height':844});errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
 pg.goto(B+'/');pg.evaluate('s=>localStorage.setItem("nerdout:v1",s)',json.dumps(state))
 try:
  pg.goto(B+'/entrar/');pg.get_by_role('tab',name='Criar conta').click()
  pg.get_by_role('textbox',name='E-mail').fill(email);pg.get_by_label('Senha').fill(pw)
  pg.get_by_label('Sua idade').select_option('18+');pg.get_by_role('checkbox',name='Li e aceito').check()
  pg.locator('form').get_by_role('button',name='Criar conta').click()
  expect(pg.get_by_text('Biblioteca salva na conta')).to_be_visible(timeout=20000)
  pg.goto(B+'/comunidade/');expect(pg.get_by_text('Revisão de segurança pendente')).to_be_visible(timeout=15000)
  pg.get_by_label('Nome de exibição').fill('Teste QA');pg.get_by_label('Identificador @').fill(handle)
  pg.get_by_label('Bio').fill('Conta temporária de teste.')
  pg.get_by_role('button',name='Astronomia',exact=True).click()
  pg.get_by_role('button',name='Livros',exact=True).click()
  pg.get_by_role('button',name='Salvar perfil').click();expect(pg.get_by_text('Perfil salvo.')).to_be_visible(timeout=15000)
  pg.get_by_role('button',name='Ver perfil').click()
  expect(pg.get_by_role('heading',name='Teste QA')).to_be_visible(timeout=15000)
  expect(pg.get_by_role('link',name='Cosmos')).to_be_visible(timeout=15000)
  expect(pg.get_by_text('Astronomia',exact=True).first).to_be_visible()
  # Visitor cannot see private profile
  v=b.new_page();v.goto(B+'/u/?nome='+handle);expect(v.get_by_role('heading',name='Perfil não disponível')).to_be_visible(timeout=15000)
  assert pg.evaluate('document.documentElement.scrollWidth<=innerWidth+2')
  assert not errs,errs
  print('PASS real UI: signup, profile edit, shared books visible to owner, private hidden from visitor, mobile width')
 finally:
  pg.goto(B+'/entrar/');pg.get_by_text('Excluir conta').click();pg.get_by_label('Digite EXCLUIR para confirmar').fill('EXCLUIR');pg.get_by_role('button',name='Excluir definitivamente').click();expect(pg.get_by_text('Conta excluída.',exact=True)).to_be_visible(timeout=15000);print('QA account deleted')
 b.close()
