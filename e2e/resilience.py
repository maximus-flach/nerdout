import json, sys
from playwright.sync_api import sync_playwright
base=sys.argv[1].rstrip('/') if len(sys.argv)>1 else 'http://127.0.0.1:4173'
failures=[]
with sync_playwright() as p:
    b=p.chromium.launch(channel='msedge')
    for case,value in [('invalid-json','{'),('null-fields',json.dumps({'onboardedAt':1,'interests':None,'items':None,'log':None,'topics':None,'history':None,'topicHistory':None})),('wrong-types',json.dumps({'onboardedAt':1,'interests':42,'items':[],'formats':'book','log':{}}))]:
        page=b.new_page(); errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
        page.add_init_script('localStorage.setItem("nerdout:v1",'+json.dumps(value)+')')
        page.goto(base+'/');page.wait_for_timeout(900)
        valid=page.locator('h1').count()>0 and not errors
        print(case,'PASS' if valid else 'FAIL',errors[:1]);
        if not valid:failures.append(case)
        page.close()
    page=b.new_page(); errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
    page.add_init_script("Storage.prototype.setItem=function(){throw new DOMException('Quota exceeded','QuotaExceededError')}")
    page.goto(base+'/');page.get_by_role('button',name='18+',exact=True).click();page.get_by_role('button',name='Começar →').click()
    page.get_by_role('button',name='Astronomia',exact=True).click();page.get_by_role('button',name='Continuar (1) →').click();page.get_by_role('button',name='Continuar →',exact=True).click();page.get_by_role('button',name='Ver meus kits',exact=False).click()
    page.wait_for_timeout(700)
    valid=page.get_by_role('heading',name='O que vamosexplorar hoje?',exact=False).count()>0 or page.locator('h1').count()>0
    if errors or not valid: failures.append('quota')
    print('quota','PASS' if valid and not errors else 'FAIL',errors[:1]);page.close()
    page=b.new_page();page.route('**/huggingface.co/**',lambda r:r.abort());page.route('**/cdn.jsdelivr.net/**',lambda r:r.abort())
    page.goto(base+'/guia/');page.get_by_label('O que despertou').fill('Fósseis e dinossauros');page.get_by_label('O que quer fazer agora?').select_option('activity');page.get_by_role('button',name='Buscar com IA').click()
    try:
        page.get_by_text('Não consegui executar o modelo neste aparelho.', exact=False).wait_for(timeout=45000)
        print('guia-sem-modelo PASS: erro e alternativa apresentados')
    except Exception:
        failures.append('guia-sem-modelo');print('guia-sem-modelo FAIL')
    page.close()
    b.close()
assert not failures, failures
