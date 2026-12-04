import json,pathlib,time,urllib.request,urllib.error
priv=pathlib.Path('C:/Users/User/Documents/NerdOut-private')
URL='https://'+(priv/'project-ref.txt').read_text().strip()+'.supabase.co'
KEY=(priv/'publishable-key.txt').read_text().strip()
def call(method,path,body=None,token=None):
    h={'apikey':KEY,'Content-Type':'application/json','Prefer':'return=representation'}
    if token:h['Authorization']='Bearer '+token
    r=urllib.request.Request(URL+path,data=json.dumps(body).encode() if body is not None else None,headers=h,method=method)
    try:
        with urllib.request.urlopen(r) as x:t=x.read().decode();return x.status,(json.loads(t) if t else None)
    except urllib.error.HTTPError as e:return e.code,e.read().decode()[:200]
ok=lambda c,m:print(('PASS ' if c else 'FAIL ')+m)
ts=int(time.time())
users=[]
for n in (1,2):
    c,d=call('POST','/auth/v1/signup',{'email':f'nerdout.qa.{ts}.{n}@example.com','password':'Teste-QA-123456'})
    ok(c==200 and isinstance(d,dict) and d.get('access_token'),f'signup {n} devolve sessão sem confirmação ({c})')
    users.append((d['user']['id'],d['access_token']))
(a,ta),(b,tb)=users
c,_=call('POST','/rest/v1/nerdout_library',{'user_id':a,'payload':{'v':1,'items':{'x':{'status':'done'}}}},ta);ok(c==201,'A grava a própria biblioteca')
c,_=call('POST','/rest/v1/nerdout_library',{'user_id':a,'payload':{'v':1}},tb);ok(c in(401,403),f'B não grava na linha de A ({c})')
c,d=call('GET','/rest/v1/nerdout_library?select=user_id',None,tb);ok(c==200 and d==[],'B não lê a biblioteca de A')
c,d=call('GET','/rest/v1/nerdout_library?select=user_id');ok(c in(401,403) or d==[],f'anônimo não lê nada ({c})')
c,d=call('PATCH',f'/rest/v1/nerdout_library?user_id=eq.{a}',{'payload':{'v':1}},tb);ok(c==200 and d==[],'B não altera A')
c,d=call('GET','/rest/v1/nerdout_library?select=payload',None,ta);ok(c==200 and d and d[0]['payload']['items']['x']['status']=='done','A lê a própria biblioteca')
c,_=call('POST','/rest/v1/rpc/delete_my_account',{});ok(c in(401,403,400),f'anônimo não exclui conta ({c})')
for uid,tok in users:
    c,_=call('POST','/rest/v1/rpc/delete_my_account',{},tok);ok(c in(200,204),f'exclusão da conta de teste ({c})')
c,_=call('POST','/auth/v1/token?grant_type=password',{'email':f'nerdout.qa.{ts}.1@example.com','password':'Teste-QA-123456'});ok(c==400,'conta excluída não entra mais')
