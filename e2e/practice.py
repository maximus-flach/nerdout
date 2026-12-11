"""Offline local acceptance; no external provider writes allowed."""
import json, os
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect
BASE='http://127.0.0.1:4183'
OUT=Path('C:/Users/User/AppData/Local/hermes/cache/scratch')/'nerdout-practice-qa'
OUT.mkdir(parents=True,exist_ok=True)
state={'v':1,'onboardedAt':1,'ageBand':'18+','interests':{'desenho':1},'personalization':{'version':1,'timezone':'America/Sao_Paulo','baseline':{'range':'1-3','declaredAt':1796994000000}}}
def btn(page,name):return page.get_by_role('button',name=name,exact=True)
def rows(page):return page.evaluate("""async()=>{const db=await new Promise((ok,no)=>{const r=indexedDB.open('nerdout-practice-v1');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);});return await new Promise(ok=>{const r=db.transaction('events').objectStore('events').getAll();r.onsuccess=()=>ok(r.result);});}""")
with sync_playwright() as p:
 browser=p.chromium.launch(channel='msedge',headless=True)
 for width in [390,1366]:
  context=browser.new_context(viewport={'width':width,'height':1000},reduced_motion='reduce',service_workers='block',accept_downloads=True)
  context.route('**/*',lambda r:r.continue_() if urlsplit(r.request.url).hostname=='127.0.0.1' else r.fulfill(status=503,headers={'access-control-allow-origin':'*'}))
  context.add_init_script('if(!localStorage.getItem("nerdout:v1"))localStorage.setItem("nerdout:v1",'+json.dumps(json.dumps(state))+');')
  context.add_init_script("window.__drawn=[];const original=CanvasRenderingContext2D.prototype.fillText;CanvasRenderingContext2D.prototype.fillText=function(text,...args){window.__drawn.push(String(text));return original.call(this,text,...args);};")
  page=context.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(BASE+'/praticar/');btn(page,'Iniciar sessão').wait_for()
  page.get_by_label('O que vai praticar?').fill('Teste timer')
  btn(page,'Iniciar sessão').click();btn(page,'Pausar').wait_for()
  page.wait_for_timeout(2100);btn(page,'Pausar').click();btn(page,'Retomar').wait_for()
  paused=[r for r in rows(page) if r['kind']=='session'][0]['payload'];assert paused['seconds']>=1
  page.reload();btn(page,'Retomar').wait_for();page.wait_for_timeout(1100)
  page.screenshot(path=str(OUT/f'timer-{width}.png'),full_page=False)
  assert [r for r in rows(page) if r['kind']=='session'][0]['payload']['seconds']==paused['seconds']
  btn(page,'Retomar').click();page.wait_for_timeout(1100);btn(page,'Encerrar e revisar').click();btn(page,'Confirmar prática').click();btn(page,'Iniciar sessão').wait_for()
  assert [r for r in rows(page) if r['kind']=='session'][0]['payload']['status']=='completed'
  assert page.evaluate("JSON.parse(localStorage.getItem('nerdout:v1')).items?.['act-desenho-1']===undefined")
  btn(page,'Registrar manualmente').click();page.get_by_label('O que vai praticar?').fill('Caderno privado');page.get_by_label('Minutos praticados').fill('15');page.get_by_label('Nota privada (opcional)').fill('SEGREDO_NAO_EXPORTAR');btn(page,'Confirmar registro manual').click();expect(page.get_by_text('Caderno privado',exact=True)).to_be_visible()
  assert sum(r['payload']['seconds'] for r in rows(page) if r['kind']=='session' and r['payload']['status']=='completed')>=900
  page.goto(BASE+'/missoes/');page.get_by_label('Nome da missão').fill('Uma sessão hoje');page.get_by_label('Meta',exact=True).fill('1');btn(page,'Criar missão').click();expect(page.get_by_text('✦ Missão concluída!',exact=True)).to_be_visible()
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
  page.screenshot(path=str(OUT/f'missions-{width}.png'),full_page=False)
  page.goto(BASE+'/wrapped/');btn(page,'Baixar PNG deste período').wait_for()
  expect(page.get_by_text('Notas, avaliações e baseline não são incluídos.',exact=True)).to_have_count(0)
  with page.expect_download() as download:btn(page,'Baixar PNG deste período').click()
  download.value.save_as(str(OUT/f'report-{width}.png'))
  drawn=page.evaluate('window.__drawn');assert not any('SEGREDO' in t or 'Desenho' in t or 'Caderno privado' in t for t in drawn),drawn
  page.get_by_label('Incluir interesses no card',exact=True).check()
  with page.expect_download():btn(page,'Baixar PNG deste período').click()
  assert any('Desenho' in t for t in page.evaluate('window.__drawn'))
  page.get_by_label('Incluir interesses no card',exact=True).uncheck()
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
  page.screenshot(path=str(OUT/f'reports-ui-{width}.png'),full_page=False)
  page.goto(BASE+'/praticar/');btn(page,'Iniciar sessão').wait_for()
  # The editable record is explicitly reclassified as manual; it does not gain XP.
  row=page.get_by_role('listitem').filter(has=page.get_by_role('heading',name='Caderno privado',exact=True))
  row.get_by_role('button',name='Editar como autodeclarado',exact=True).click();page.get_by_label('Minutos praticados').fill('20');btn(page,'Salvar edição').click()
  expect(page.get_by_text('Caderno privado',exact=True)).to_be_visible()
  assert [r for r in rows(page) if r['payload'].get('title')=='Caderno privado'][0]['payload']['seconds']==1200
  row=page.get_by_role('listitem').filter(has=page.get_by_role('heading',name='Caderno privado',exact=True));row.get_by_role('button',name='Excluir registro',exact=True).click();expect(page.get_by_text('Caderno privado',exact=True)).to_have_count(0)
  deleted=[r['payload'] for r in rows(page) if r['payload'].get('deleted')];assert len(deleted)==1 and not deleted[0].get('note') and deleted[0]['title']=='Registro excluído'
  page.screenshot(path=str(OUT/f'practice-{width}.png'),full_page=False)
  page.goto(BASE+'/perfil/');btn(page,'Apagar tudo e recomeçar').click();btn(page,'Confirmar: apagar todos os meus dados').click();page.wait_for_url(BASE+'/');assert rows(page)==[]
  assert not errors,errors
  print('PASS',width,'timer/pause/reload/review/manual/mission/report PNG/edit/delete/no JS errors/no overflow')
  context.close()
 browser.close()
print('Evidence:',OUT)
