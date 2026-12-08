"""Real Supabase profile privacy tests. All temporary accounts are deleted in finally."""
import json,time,secrets,urllib.request,urllib.error,re,pathlib
root=pathlib.Path(__file__).resolve().parents[1]
src=(root/'src/lib/account.ts').read_text(encoding='utf-8')
URL=re.search(r'SUPABASE_URL = "([^"]+)"',src)[1];KEY=re.search(r'SUPABASE_KEY = "([^"]+)"',src)[1]
def api(path,body=None,token=None,method=None):
 h={'apikey':KEY,'Content-Type':'application/json'}
 if token:h['Authorization']='Bearer '+token
 r=urllib.request.Request(URL+path,data=json.dumps(body).encode()if body is not None else None,headers=h,method=method or ('POST'if body is not None else 'GET'))
 try:
  with urllib.request.urlopen(r,timeout=20)as x:
   s=x.read().decode();return x.status,json.loads(s)if s else None
 except urllib.error.HTTPError as e:
  try:return e.code,json.loads(e.read())
  except Exception:return e.code,None
users=[];checks=0
try:
 for i in range(2):
  code,u=api('/auth/v1/signup',{'email':f'nerdout.social.qa.{time.time_ns()}.{i}@example.com','password':secrets.token_urlsafe(24)})
  assert code==200 and u.get('access_token'),('signup',code)
  users.append(u)
 a,b=users;ta,tb=a['access_token'],b['access_token'];handle='qa_'+str(time.time_ns())[-16:]
 def save(data,t=ta):return api('/rest/v1/rpc/nerdout_profile_save',{'input':data},t)
 base={'username':handle,'display_name':'Teste técnico social','bio':'Conta temporária de teste; será excluída.','interests':['Astronomia'],'visibility':'private','share_formats':[]}
 code,data=save(base);assert code==200,(code,data);checks+=1
 code,own=api('/rest/v1/rpc/nerdout_profile_get',{},ta);assert code==200 and own['owner'] and own['library']==[],(code,own);checks+=1
 for token in (None,tb):
  code,d=api('/rest/v1/rpc/nerdout_profile_get',{'handle':handle},token);assert code==200 and d is None,(code,d);checks+=1
 code,d=api('/rest/v1/rpc/nerdout_profile_search',{'term':handle});assert code==200 and d==[],(code,d);checks+=1
 for change in ({'username':'admin'},{'username':handle+'x'},{'theme':{'background':'url(javascript:1)'}},{'visibility':'public'},{'xp':99999}):
  code,d=save({**base,**change});assert code>=400,(change,code,d);checks+=1
 code,d=api('/rest/v1/nerdout_profiles?select=*',token=tb);assert code in (401,403),(code,d);checks+=1
 code,d=api('/rest/v1/nerdout_social_members',{'user_id':a['user']['id'],'safety_category':'adult','approved':True},ta);assert code in(401,403),(code,d);checks+=1
 print('PASS',checks,'live profile/privacy checks: owner-only private profile, no public search leak, server cooldown, reserved handles, no raw CSS, no XP forgery or safety self-approval.')
finally:
 for u in users:
  c,_=api('/rest/v1/rpc/delete_my_account',{},u['access_token']);print('QA account cleanup',c);assert c in(200,204)
