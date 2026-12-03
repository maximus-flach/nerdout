"""Check exact Wikidata identities for missing covers; otherwise use labelled original art."""
import json, pathlib, collections, re, subprocess, urllib.parse, time
root=pathlib.Path(__file__).resolve().parents[1]
p=root/'src/data/catalog.json'
d=json.loads(p.read_text(encoding='utf-8'))
missing=[i for i in d['items'] if not i.get('image')]
ids=[i['id'][3:].upper() for i in missing if re.fullmatch(r'wd-q\d+',i['id'])]
ua='NerdOutCatalog/1.0 (https://github.com/maximus-flach/nerdout)'
def get(base,params):
    raw=subprocess.check_output(['curl','-fsS','--retry','1','--max-time','18','-A',ua,base+'?'+urllib.parse.urlencode(params)])
    return json.loads(raw)
try:
    entities=get('https://www.wikidata.org/w/api.php',dict(action='wbgetentities',ids='|'.join(ids),props='claims',format='json'))['entities'] if ids else {}
    names={qid: e['claims']['P18'][0]['mainsnak']['datavalue']['value'] for qid,e in entities.items() if 'P18' in e.get('claims',{}) and 'datavalue' in e['claims']['P18'][0]['mainsnak']}
    time.sleep(1)
    files=get('https://commons.wikimedia.org/w/api.php',dict(action='query',titles='|'.join('File:'+n for n in names.values()),prop='imageinfo',iiprop='url|extmetadata',iiurlwidth=400,format='json'))['query']['pages'] if names else {}
    approved={x['title'].replace('_',' '):x['imageinfo'][0] for x in files.values() if x.get('imageinfo') and re.match(r'^(CC BY|CC0|Public domain)',x['imageinfo'][0].get('extmetadata',{}).get('LicenseShortName',{}).get('value',''),re.I)}
except (subprocess.SubprocessError, ValueError, KeyError) as exc:
    print('Sem metadados de capa nesta execução:',exc); names={}; approved={}
shapes={'activity':'<path d="M42 150 L112 225 L255 65 M42 230h215"/>','game':'<path d="M65 120h170l35 105-44 25-50-50h-52l-50 50-44-25z M84 166h53m-27-27v54m100-24h1m21-23h1"/>','book':'<path d="M45 70h90l15 25 15-25h90v150h-90l-15 25-15-25H45z M150 95v148"/>','series':'<rect x="39" y="78" width="222" height="152" rx="12"/><path d="M126 118l70 36-70 36z M100 254h100"/>'}
folder=root/'public/art';folder.mkdir(exist_ok=True)
for kind,shape in shapes.items():
    (folder/f'{kind}.svg').write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 360"><rect width="300" height="360" fill="#09060d"/><path d="M0 310L300 35M0 340L300 65" stroke="#8a02fc" stroke-width="22" opacity=".4"/><g fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round">{shape}</g><path d="M35 315h95" stroke="#8a02fc" stroke-width="8"/></svg>',encoding='utf-8')
c=collections.Counter()
for item in missing:
    name=names.get(item['id'][3:].upper()); info=approved.get('File:'+name.replace('_',' ')) if name else None
    if info and (info.get('thumburl') or info.get('url')):
        item.update(image=info.get('thumburl') or info['url'],imageCredit=info['descriptionurl'], imageLabel='Imagem de referência · Wikimedia Commons'); c['commons']+=1
    else:
        item.update(image='art/'+item['kind']+'.svg',imageLabel='Ilustração NerdOut'); c[item['kind']]+=1
p.write_text(json.dumps(d,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
print(dict(c));print('Sem imagem:',sum(not i.get('image') for i in d['items']))
