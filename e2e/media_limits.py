"""Browser media acceptance, real decoded files and IndexedDB readback; no provider writes.
Run: uv run --python 3.11 --with playwright --with pillow --with piexif python e2e/media_limits.py [base]
"""
import base64,io,json,os,pathlib,shutil,subprocess,sys
from urllib.parse import urlsplit
from PIL import Image,ImageDraw
import piexif
from playwright.sync_api import sync_playwright,expect
BASE=(sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:4195').rstrip('/')
assert urlsplit(BASE).hostname in ('127.0.0.1','nerdout-br.vercel.app','maximus-flach.github.io')
OUT=pathlib.Path('C:/Users/User/AppData/Local/hermes/cache/scratch/nerdout-media-qa');OUT.mkdir(parents=True,exist_ok=True)
ffmpeg=shutil.which('ffmpeg');assert ffmpeg,'FFmpeg is required for real QA video fixtures'
for name,seconds in [('short-video.mp4',2),('long-video.mp4',62)]:
 if not (OUT/name).exists():subprocess.run([ffmpeg,'-y','-loglevel','error','-f','lavfi','-i','testsrc=size=160x90:rate=10','-t',str(seconds),'-pix_fmt','yuv420p',str(OUT/name)],check=True)
photo=Image.new('RGB',(3200,2400),'orange');ImageDraw.Draw(photo).rectangle((400,400,2800,2000),fill='blue')
metadata=piexif.dump({'0th':{piexif.ImageIFD.ImageDescription:b'QA synthetic metadata'},'GPS':{piexif.GPSIFD.GPSLatitudeRef:b'N',piexif.GPSIFD.GPSLatitude:((1,1),(2,1),(3,1)),piexif.GPSIFD.GPSLongitudeRef:b'E',piexif.GPSIFD.GPSLongitude:((4,1),(5,1),(6,1))}})
photos=[]
for i in range(5):
 path=OUT/f'qa-photo-{i}.jpg';photo.save(path,exif=metadata);photos.append(str(path))
assert piexif.load(photos[0])['GPS'],'Positive EXIF fixture must actually contain GPS'
huge=OUT/'oversize.mp4'
with huge.open('wb') as file:file.truncate(100*1024*1024+1)
state={'v':1,'onboardedAt':1,'ageBand':'18+','interests':{'desenho':1}}
checks=[]
def check(label):checks.append(label);print('PASS',label,flush=True)
def rows(page):return page.evaluate('''async()=>{const db=await new Promise((ok,no)=>{const r=indexedDB.open('nerdout-practice-media-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('files',{keyPath:'id'}).createIndex('owner','owner');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});try{return await new Promise((ok,no)=>{const r=db.transaction('files').objectStore('files').getAll();r.onsuccess=()=>ok(r.result.map(x=>({id:x.id,owner:x.owner,bytes:x.blob.size,type:x.blob.type})));r.onerror=()=>no(r.error)});}finally{db.close()}}''')
def wait_count(page,count):page.wait_for_function('''async n=>{const d=await new Promise(ok=>{const r=indexedDB.open('nerdout-practice-media-v1');r.onsuccess=()=>ok(r.result)});try{return await new Promise(ok=>{const r=d.transaction('files').objectStore('files').count();r.onsuccess=()=>ok(r.result===n)});}finally{d.close()}}''',arg=count)
with sync_playwright() as p:
 browser=p.chromium.launch(channel='msedge',headless=True)
 for width in (390,1366):
  context=browser.new_context(viewport={'width':width,'height':1000},service_workers='block',reduced_motion='reduce')
  context.route('**/*',lambda r:r.continue_() if urlsplit(r.request.url).hostname==urlsplit(BASE).hostname else r.fulfill(status=503,headers={'access-control-allow-origin':'*'}))
  context.add_init_script('if(!localStorage.getItem("nerdout:v1"))localStorage.setItem("nerdout:v1",'+json.dumps(json.dumps(state))+');')
  page=context.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(BASE+'/praticar/');page.get_by_role('button',name='Registrar manualmente',exact=True).click()
  gallery=lambda:page.get_by_label('Anexar foto ou vídeo da galeria',exact=True)
  gallery().set_input_files(str(OUT/'long-video.mp4'));expect(page.get_by_role('alert').filter(has_text='60')).to_be_visible();assert not rows(page);check(f'{width}: 62-second video rejected before IndexedDB storage')
  gallery().set_input_files({'name':'broken.mp4','mimeType':'video/mp4','buffer':b'QA invalid video'});expect(page.get_by_role('alert').filter(has_text='ler o vídeo')).to_be_visible();assert not rows(page);check(f'{width}: undecodable video rejected, no orphan Blob')
  gallery().set_input_files(str(huge));expect(page.get_by_role('alert').filter(has_text='100 MB')).to_be_visible();assert not rows(page);check(f'{width}: >100 MiB rejected before decoding/storage')
  gallery().set_input_files(str(OUT/'short-video.mp4'));expect(page.get_by_role('button',name='Ver vídeo',exact=True)).to_have_count(1);assert len(rows(page))==1
  page.get_by_role('button',name='Ver vídeo',exact=True).click();dialog=page.get_by_role('dialog',name='Vídeo da prática');expect(dialog).to_be_visible();page.wait_for_function('document.querySelector("dialog video")?.readyState>=2');assert dialog.locator('video').evaluate('(v)=>v.duration')<3;dialog.get_by_role('button',name='Fechar',exact=True).click();check(f'{width}: accepted video opens an actual playable local viewer')
  remove=page.get_by_role('button',name='Remover anexo',exact=True);box=remove.bounding_box();assert box['width']>=44 and box['height']>=44
  video_box=page.get_by_role('button',name='Ver vídeo',exact=True).bounding_box();assert box['y']>=video_box['y']+video_box['height']-.5
  remove.click();wait_count(page,0);check(f'{width}: 44px removal target does not overlap viewer and deletes stored video')
  gallery().set_input_files(photos);expect(page.get_by_role('alert').filter(has_text='4')).to_be_visible();expect(page.get_by_role('button',name='Ver foto',exact=True)).to_have_count(4);assert len(rows(page))==4;assert gallery().count()==0;check(f'{width}: five-photo batch accepts only four and hides add control')
  data=page.evaluate('''async id=>{const db=await new Promise(ok=>{const r=indexedDB.open('nerdout-practice-media-v1');r.onsuccess=()=>ok(r.result)});const b=await new Promise(ok=>{const r=db.transaction('files').objectStore('files').get(id);r.onsuccess=()=>ok(r.result.blob)});db.close();return await new Promise(ok=>{const f=new FileReader();f.onload=()=>ok(f.result);f.readAsDataURL(b)})}''',rows(page)[0]['id'])
  image=Image.open(io.BytesIO(base64.b64decode(data.split(',',1)[1])));assert max(image.size)==1600 and len(image.getexif())==0;check(f'{width}: stored JPEG resized to 1600px; real input EXIF/GPS removed')
  before={r['id'] for r in rows(page)};page.get_by_role('button',name='Remover anexo',exact=True).first.click();wait_count(page,3);assert len(before-{r['id'] for r in rows(page)})==1;check(f'{width}: removing one photo deletes only its Blob')
  name=f'QA media cleanup {width}';page.get_by_label('O que vai praticar?').fill(name);page.get_by_role('button',name='Confirmar registro manual',exact=True).click();expect(page.get_by_role('heading',name=name,exact=True)).to_be_visible();page.reload();expect(page.get_by_role('button',name='Ver foto',exact=True)).to_have_count(3);wait_count(page,3);check(f'{width}: saved media survive reload')
  page.locator('li').filter(has=page.get_by_role('heading',name=name,exact=True)).get_by_role('button',name='Excluir registro',exact=True).click();wait_count(page,0);expect(page.get_by_role('button',name='Ver foto',exact=True)).to_have_count(0);check(f'{width}: deleting session erases all associated Blobs')
  page.get_by_role('button',name='Registrar manualmente',exact=True).click();gallery().set_input_files(photos[0]);expect(page.get_by_role('button',name='Ver foto',exact=True)).to_have_count(1);assert len(rows(page))==1
  page.goto(BASE+'/perfil/');page.get_by_role('button',name='Apagar tudo e recomeçar',exact=True).click();page.get_by_role('button',name='Confirmar: apagar todos os meus dados',exact=True).click();wait_count(page,0);check(f'{width}: device reset clears unsaved draft media too')
  assert not errors,errors;context.close()
 browser.close()
(OUT/'browser-report.json').write_text(json.dumps({'base':BASE,'passed':True,'checks':checks},ensure_ascii=False,indent=2),encoding='utf-8');print('ALL MEDIA ACCEPTANCE PASS',len(checks))
