"""Browser mock seam: XP only follows explicit completion/undo, never initial cloud load."""
import json,time,sys
from playwright.sync_api import sync_playwright
B=(sys.argv[1]if len(sys.argv)>1 else'http://127.0.0.1:4173').rstrip('/')
uid='00000000-0000-4000-8000-000000000001';state={'v':1,'onboardedAt':1,'ageBand':'18+','formats':['activity'],'freeTime':None,'interests':{'astronomia':1},'requested':[],'items':{},'history':[],'topics':{},'topicHistory':[],'ext':{},'log':[],'guideFeedback':{}}
session={'access_token':'a.b.c','refresh_token':'r','token_type':'bearer','expires_in':36000,'expires_at':int(time.time())+36000,'user':{'id':uid,'aud':'authenticated','role':'authenticated','email':'qa@example.com','app_metadata':{},'user_metadata':{},'created_at':'2026-01-01T00:00:00Z'}}
with sync_playwright()as p:
 b=p.chromium.launch(channel='msedge');page=b.new_page();ops=[]
 def route(r):
  headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}
  if r.request.method=='OPTIONS':return r.fulfill(status=204,headers=headers)
  if 'nerdout_social'in r.request.url:
   data=r.request.post_data_json;op=data['op'];ops.append(op)
   out={'approved':True,'admin':False,'dm_ready':False}if op=='status'else{'xp':20,'days':1,'streak':1,'lit':True,'rank':'Centelha','rules':'test'}
  else:out=[{'payload':state,'updated_at':'2026-01-01T00:00:00Z'}]if r.request.method=='GET'else[]
  r.fulfill(status=200,headers=headers,content_type='application/json',body=json.dumps(out))
 page.route('**/*.supabase.co/**',route)
 page.add_init_script('localStorage.setItem("nerdout:v1",'+json.dumps(json.dumps(state))+');localStorage.setItem("nerdout:auth",'+json.dumps(json.dumps(session))+');localStorage.setItem("nerdout:owner",'+json.dumps(uid)+');')
 page.goto(B+'/fazer/');page.wait_for_timeout(1000);assert not any(x in ops for x in ['complete','undo_complete'])
 def operation(op):return lambda r:'nerdout_social'in r.url and r.method=='POST'and r.post_data_json.get('op')==op
 with page.expect_request(operation('complete'),timeout=5000):page.get_by_role('button',name='Fiz!',exact=True).first.click()
 with page.expect_request(operation('undo_complete'),timeout=5000):page.get_by_role('button',name='Desfazer',exact=True).click()
 b.close()
print('PASS: explicit done and undo emit XP operations; initial state/cloud load does not.')
