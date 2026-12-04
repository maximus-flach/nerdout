"""Deterministic regression for jsonb key order and shared-device account ownership."""
import json,time,sys
from playwright.sync_api import sync_playwright,expect
BASE=(sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:4173').rstrip('/')
STATE={'v':1,'onboardedAt':1,'ageBand':'18+','formats':[],'freeTime':None,'interests':{'astronomia':1},'requested':[],'items':{},'history':[],'topics':{},'topicHistory':[],'ext':{},'log':[],'guideFeedback':{}}
USER={'id':'00000000-0000-4000-8000-000000000002','aud':'authenticated','role':'authenticated','email':'qa@example.com','app_metadata':{},'user_metadata':{},'created_at':'2026-01-01T00:00:00Z'}
SESSION={'access_token':'a.b.c','refresh_token':'r','token_type':'bearer','expires_in':36000,'expires_at':int(time.time())+36000,'user':USER}
with sync_playwright() as p:
 b=p.chromium.launch(channel='msedge')
 for other in (False,True):
  ctx=b.new_context(service_workers='block');pg=ctx.new_page();writes=[]
  def cloud(route):
   req=route.request
   headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}
   if req.method=='OPTIONS':return route.fulfill(status=204,headers=headers)
   if req.method!='GET':writes.append(req.method)
   payload=dict(reversed(list(STATE.items())))
   payload.pop('guideFeedback', None) # pre-normalization cloud snapshots omit optional fields
   data=[] if other else [{'payload':payload,'updated_at':'2026-01-01T00:00:00Z'}]
   route.fulfill(status=200,headers=headers,content_type='application/json',body=json.dumps(data))
  pg.route('**/*.supabase.co/**',cloud)
  pg.add_init_script('localStorage.setItem("nerdout:v1",'+json.dumps(json.dumps(STATE))+');localStorage.setItem("nerdout:auth",'+json.dumps(json.dumps(SESSION))+');localStorage.setItem("nerdout:owner",'+json.dumps('another-owner' if other else USER['id'])+');')
  pg.goto(BASE+'/entrar/')
  if other:
   expect(pg.get_by_role('button',name='Usar a da conta')).to_be_visible(timeout=15000)
   pg.wait_for_timeout(1800);assert not writes,'other account library uploaded without consent'
  else:
   expect(pg.get_by_text('Biblioteca salva na conta',exact=False)).to_be_visible(timeout=15000)
   expect(pg.get_by_role('button',name='Usar a da conta')).to_have_count(0)
  print('PASS','different owner blocked' if other else 'jsonb reordered keys produce no conflict')
  ctx.close()
 b.close()
