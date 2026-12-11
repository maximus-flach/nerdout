"""Intercepted Supabase protocol fixtures, not a live cloud test. SQL is tested separately."""
import json,time
from urllib.parse import urlsplit,parse_qs
from playwright.sync_api import sync_playwright,expect
BASE='http://127.0.0.1:4183'
A='11111111-1111-4111-8111-111111111111';B='22222222-2222-4222-8222-222222222222'
cloud={}; requests=[];offline=[True]
state={'v':1,'onboardedAt':1,'ageBand':'18+','interests':{'desenho':1},'items':{},'log':[],'personalization':{'version':1,'timezone':'America/Sao_Paulo'}}
def context(browser,owner):
 c=browser.new_context(service_workers='block')
 session={'access_token':'a.b.c','refresh_token':'fixture','token_type':'bearer','expires_at':int(time.time())+36000,'user':{'id':owner,'aud':'authenticated','role':'authenticated','email':'fixture@example.invalid','app_metadata':{},'user_metadata':{},'created_at':'2026-01-01T00:00:00Z'}}
 c.add_init_script('if(!localStorage.getItem("nerdout:owner")){localStorage.setItem("nerdout:owner",'+json.dumps(owner)+');localStorage.setItem("nerdout:auth",'+json.dumps(json.dumps(session))+');localStorage.setItem("nerdout:v1",'+json.dumps(json.dumps(state))+');}')
 def provider(r):
  url=urlsplit(r.request.url)
  if url.hostname=='127.0.0.1':return r.continue_()
  headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}
  def reply(data,status=200):return r.fulfill(status=status,headers=headers,body=json.dumps(data,sort_keys=True),content_type='application/json')
  if r.request.method=='OPTIONS':return r.fulfill(status=204,headers=headers)
  if '/nerdout_library' in url.path:return reply([{'payload':state,'updated_at':'2026-01-01T00:00:00Z'}])
  if '/nerdout_practice_put' in url.path:
   if offline[0]:return reply({'message':'fixture offline'},503)
   body=r.request.post_data_json;assert body['p_owner']==owner
   payload=body['p_payload'];key=(owner,body['p_kind'],payload['id']);old=cloud.get(key)
   if old is None or payload['updatedAt']>old['updatedAt'] or payload['updatedAt']==old['updatedAt'] and payload.get('deleted'):cloud[key]=payload
   requests.append(key);return reply(cloud[key])
  if '/nerdout_practice_events' in url.path:
   if offline[0]:return reply({'message':'fixture offline'},503)
   query=parse_qs(url.query);assert query['user_id']==['eq.'+owner]
   return reply([{'kind':kind,'payload':payload} for (uid,kind,id),payload in cloud.items() if uid==owner])
  return reply(None)
 c.route('**/*',provider)
 return c
with sync_playwright() as p:
 browser=p.chromium.launch(channel='msedge',headless=True)
 c=context(browser,A);page=c.new_page();page.goto(BASE+'/praticar/');page.get_by_role('button',name='Registrar manualmente',exact=True).click();page.get_by_label('O que vai praticar?').fill('Privado conta A');page.get_by_role('button',name='Confirmar registro manual',exact=True).click();expect(page.get_by_text('Privado conta A',exact=True)).to_be_visible()
 page.wait_for_timeout(2000);assert not cloud
 offline[0]=False;page.get_by_text('Dados e backup',exact=True).click();page.get_by_role('button',name='Sincronizar histórico',exact=True).click();expect(page.get_by_text('Histórico sincronizado',exact=True)).to_be_visible();expect(page.get_by_text('registros locais pendentes',exact=False)).to_have_count(0)
 page.get_by_role('button',name='Sincronizar histórico',exact=True).click();page.wait_for_timeout(400);assert len(cloud)==1
 second=context(browser,A);p2=second.new_page();p2.goto(BASE+'/praticar/');expect(p2.get_by_text('Privado conta A',exact=True)).to_be_visible(timeout=15000)
 third=context(browser,B);p3=third.new_page();p3.goto(BASE+'/praticar/');p3.get_by_role('button',name='Registrar manualmente',exact=True).click();p3.get_by_label('O que vai praticar?').fill('Privado conta B');p3.get_by_role('button',name='Confirmar registro manual',exact=True).click();expect(p3.get_by_text('Privado conta B',exact=True)).to_be_visible();expect(p3.get_by_text('Privado conta A',exact=True)).to_have_count(0)
 p3.get_by_text('Dados e backup',exact=True).click();p3.get_by_role('button',name='Sincronizar histórico',exact=True).click();expect(p3.get_by_text('Histórico sincronizado',exact=True)).to_be_visible();assert len(cloud)==2
 page.goto(BASE+'/entrar/');page.get_by_role('button',name='Sair',exact=True).click();page.goto(BASE+'/praticar/');expect(page.get_by_role('button',name='Iniciar sessão',exact=True)).to_be_visible();expect(page.get_by_text('Privado conta A',exact=True)).to_have_count(0)
 for ctx in (c,second,third):ctx.close()
 browser.close()
print('PASS intercepted protocol fixtures: offline outbox, canonical reordered JSON acknowledgment, UUID retry, second device, A/B isolation and logout. Not a production-cloud validation.')
