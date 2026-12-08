"""Real social backend integration. Temporary accounts/content are labelled QA and deleted."""
import json,time,secrets,urllib.request,urllib.error,re,pathlib,subprocess,sys,uuid,base64
ROOT=pathlib.Path(__file__).resolve().parents[1];S=(ROOT/'src/lib/account.ts').read_text(encoding='utf-8')
URL=re.search(r'SUPABASE_URL = "([^"]+)"',S)[1];KEY=re.search(r'SUPABASE_KEY = "([^"]+)"',S)[1]
users=[];uploads=[];passed=0
opener=urllib.request.build_opener()
def api(path,body=None,token=None,method=None,raw=None,ctype='application/json'):
 headers={'apikey':KEY,'Content-Type':ctype}
 if token:headers['Authorization']='Bearer '+token
 data=raw if raw is not None else json.dumps(body).encode()if body is not None else None
 req=urllib.request.Request(URL+path,headers=headers,data=data,method=method or('POST'if data is not None else'GET'))
 try:
  with opener.open(req,timeout=25)as r:
   s=r.read().decode();return r.status,json.loads(s)if s else None
 except urllib.error.HTTPError as e:
  try:return e.code,json.loads(e.read())
  except Exception:return e.code,None

def sql(text):
 p=pathlib.Path('C:/Users/User/AppData/Local/hermes/cache/scratch/social-fixture-'+uuid.uuid4().hex+'.sql');p.write_text(text,encoding='utf-8')
 try:subprocess.run([sys.executable,'C:/Users/User/AppData/Local/hermes/cache/scratch/nerd-social-db.py',str(p)],check=True,capture_output=True,text=True)
 finally:p.unlink(missing_ok=True)
def check(ok,label):
 global passed
 assert ok,label
 passed+=1;print('PASS',label)
def call(op,args=None,i=0,success=True):
 code,data=api('/rest/v1/rpc/nerdout_social',{'op':op,'args':args or{}},users[i]['access_token']if i is not None else None)
 if success:assert code==200,(op,code,data)
 else:assert code>=400,(op,code,data)
 return data
try:
 for i in range(3):
  code,u=api('/auth/v1/signup',{'email':f'nerdout.socialfull.qa.{time.time_ns()}.{i}@example.com','password':secrets.token_urlsafe(24)})
  assert code==200 and u.get('access_token'),('signup',code);u['handle']='qa_'+str(time.time_ns())[-15:];users.append(u)
 ids=[u['user']['id']for u in users]
 sql('begin;'+''.join("insert into public.nerdout_social_members(user_id,safety_category,approved,age_assured,reviewed_at)values('"+v+"','adult',true,"+('false'if i==1 else'true')+",now());"for i,v in enumerate(ids))+"insert into public.nerdout_social_admins values('"+ids[0]+"');commit;")
 for u in users:
  code,d=api('/rest/v1/rpc/nerdout_profile_save',{'input':{'username':u['handle'],'display_name':'Teste QA — não é usuário real','bio':'Conteúdo técnico temporário; será excluído.','visibility':'public','searchable':True,'show_progress':True,'interests':['Astronomia']}},u['access_token']);assert code==200,(code,d)
 A,B,C=[u['handle']for u in users]
 call('follow',{'username':B});call('follow',{'username':A},1)
 check(call('followers',{'username':A},1)['followers']==1,'seguidores reais contabilizados')
 call('dm_open',{'username':B},success=False);check(True,'DM sem idade assegurada negada')
 sql("update public.nerdout_social_members set age_assured=true where user_id='"+ids[1]+"';")
 thread=call('dm_open',{'username':B})['thread_id'];call('dm_send',{'thread_id':thread,'body':'Mensagem QA temporária.'})
 messages=call('dm_list',{'thread_id':thread},1);check(len(messages)==1 and not messages[0]['own'],'DM entre participantes permitidos')
 call('dm_list',{'thread_id':thread},2,False);check(True,'terceiro não acessa conversa')
 call('dm_send',{'thread_id':thread,'body':'https://example.com'},success=False);check(True,'links externos em DM beta negados')
 call('report',{'kind':'message','target':messages[0]['id'],'reason':'other'},1)
 check(call('admin_queue')['reports'][0]['evidence']['body']=='Mensagem QA temporária.','denúncia preserva somente mensagem alvo como evidência')
 call('block',{'username':A},1);call('dm_send',{'thread_id':thread,'body':'não pode'},success=False);check(True,'bloqueio interrompe mensagens')
 call('unblock',{'username':A},1);call('follow',{'username':B});call('follow',{'username':A},1)
 sql("update public.nerdout_social_members set safety_category='teen',guardian_verified=true where user_id='"+ids[1]+"';")
 call('dm_open',{'username':B},success=False);check(True,'adulto não conversa com adolescente')
 sql("update public.nerdout_social_members set safety_category='adult' where user_id='"+ids[1]+"';")
 post=call('post_create',{'body':'POST QA TÉCNICO — será excluído.'})['id']
 check(call('posts',{'username':A},1)==[],'post não revisado invisível a terceiros')
 call('post_remove',{'post_id':post},1,False);check(True,'outra conta não remove post alheio')
 call('admin_decide',{'kind':'post','id':post,'approve':True});call('like',{'post_id':post},1);call('like',{'post_id':post},1)
 check(call('posts',{'username':A},1)[0]['likes']==1,'curtida repetida não duplica')
 comment=call('comment_create',{'post_id':post,'body':'Comentário QA temporário.'},1)['id']
 check(call('comments',{'post_id':post},2)==[],'comentário não revisado invisível')
 call('admin_decide',{'kind':'comment','id':comment,'approve':True});check(len(call('comments',{'post_id':post},2))==1,'comentário aprovado visível')
 call('admin_queue',i=2,success=False);check(True,'moderação não pode ser assumida por cliente')
 call('post_create',{'body':'QA','image_path':ids[1]+'/foreign.jpg'},success=False);check(True,'foto de outra conta não pode ser usada')
 # Real safe JPEG fixture, no identifiable person; upload remains private.
 from PIL import Image
 import io
 buf=io.BytesIO();Image.new('RGB',(32,32),'#8a02fc').save(buf,'JPEG');obj=ids[0]+'/'+str(uuid.uuid4())+'.jpg'
 code,d=api('/storage/v1/object/nerdout-social/'+obj,token=users[0]['access_token'],raw=buf.getvalue(),ctype='image/jpeg');assert code in(200,201),(code,d);uploads.append(obj)
 call('media_register',{'object_key':obj,'purpose':'post'})
 code,_=api('/storage/v1/object/sign/nerdout-social/'+obj,{'expiresIn':60},users[2]['access_token']);check(code>=400,'imagem pendente não pode ser lida por terceiro')
 photo=call('post_create',{'body':'FOTO QA temporária','image_path':obj})['id']
 call('admin_decide',{'kind':'post','id':photo,'approve':True},success=False);check(True,'post com imagem não revisada não publica')
 call('admin_decide',{'kind':'media','id':obj,'approve':True,'review_confirmed':True});call('admin_decide',{'kind':'post','id':photo,'approve':True})
 code,_=api('/storage/v1/object/sign/nerdout-social/'+obj,{'expiresIn':60},users[2]['access_token']);check(code==200,'imagem aprovada em post visível permite URL temporária')
 catalog=json.loads((ROOT/'src/data/catalog.json').read_text(encoding='utf-8'))['items'];items=[i['id']for i in catalog if i.get('minAge',18)<=18][:4]
 score=call('complete',{'item_id':items[0]});check(score['xp']==20 and score['streak']==1,'conclusão dá XP e um dia de fogo')
 check(call('complete',{'item_id':items[0]})['xp']==20,'repetir item não gera XP extra')
 call('complete',{'item_id':items[1]});call('complete',{'item_id':items[2]});call('complete',{'item_id':items[3]},success=False);check(True,'limite diário de XP imposto no servidor')
 check(call('undo_complete',{'item_id':items[0]})['xp']==40,'desfazer retira XP')
 board=call('ranking',i=None);check(all(x['simulated']and'Bot de demonstração'in x['name']for x in board['demonstration']),'bots identificados e separados dos usuários')
 check(not any(p['username'].startswith('bot')for p in board['people']),'bots não entram na classificação real')
 code,d=api('/rest/v1/nerdout_messages?select=*',token=users[2]['access_token']);check(code in(401,403),'acesso direto a mensagens negado')
 print('TOTAL',passed,'real social checks passed')
finally:
 if users and uploads:api('/storage/v1/object/nerdout-social',{'prefixes':uploads},users[0]['access_token'],method='DELETE')
 for u in users:
  code,_=api('/rest/v1/rpc/delete_my_account',{},u['access_token']);print('QA cleanup',code);assert code in(200,204)
