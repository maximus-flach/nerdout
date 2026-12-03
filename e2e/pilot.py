import json, sys
from playwright.sync_api import sync_playwright, expect
base = sys.argv[1].rstrip('/') if len(sys.argv) > 1 else 'http://localhost:4173'
with sync_playwright() as p:
    b = p.chromium.launch(channel='msedge')
    page = b.new_page(accept_downloads=True)
    state={'onboardedAt':1,'ageBand':'18+','interests':{'astronomia':1}}
    page.add_init_script('if (!localStorage.getItem("nerdout:v1")) localStorage.setItem("nerdout:v1",'+json.dumps(json.dumps(state))+')')
    page.goto(base+'/piloto/')
    page.get_by_role('button',name='Iniciar piloto').click()
    page.goto(base+'/fazer/')
    page.locator('img[src*="/art/activity.svg"]').first.wait_for()
    page.get_by_role('button',name='Fiz!',exact=True).first.click()
    page.goto(base+'/piloto/')
    with page.expect_download() as download:
        page.get_by_role('link',name='Baixar resumo').click()
    with open(download.value.path(),encoding='utf8') as f:
        data=json.load(f)
    assert data == {'versao':1,'janelaCompleta':False,'iniciouOuConcluiu':True,'iniciados':0,'concluidos':1,'atividadesForaDaTelaConcluidas':1},data
    page.get_by_role('button',name='Encerrar e apagar piloto').click()
    expect(page.get_by_role('button',name='Iniciar piloto')).to_be_visible()
    page.evaluate('''() => { const s = JSON.parse(localStorage.getItem('nerdout:v1')); s.ageBand='11-12'; localStorage.setItem('nerdout:v1',JSON.stringify(s)); }''')
    page.reload()
    expect(page.get_by_text('O piloto experimental está disponível apenas para perfis adultos.')).to_be_visible()
    page.goto(base+'/conteudo/yc-uc_fk7hhbl7vv_7k8tyqjd5a/')
    expect(page.get_by_text('Este conteúdo não está disponível para a sua faixa de idade.')).to_be_visible()
    b.close()
print('OK: piloto, exportação, exclusão, faixa etária, imagem de atividade e acesso direto.')
