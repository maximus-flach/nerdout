import json, sys
from playwright.sync_api import sync_playwright, expect
base=sys.argv[1].rstrip('/') if len(sys.argv)>1 else 'http://localhost:4173'
with sync_playwright() as p:
    b=p.chromium.launch(channel='msedge')
    page=b.new_page(viewport={'width':390,'height':844})
    state=json.dumps({'onboardedAt':1,'ageBand':'18+','interests':{'educacao':1}})
    page.add_init_script(f'localStorage.setItem("nerdout:v1",{json.dumps(state)})')
    page.goto(base+'/interesse/educacao/')
    expect(page.get_by_role('heading',name='Educação',exact=True,level=1)).to_be_visible(timeout=8000)
    expect(page.get_by_role('region',name='Seleção de IA para começar')).to_be_visible()
    page.goto(base+'/interesse/psicanalise/')
    expect(page.get_by_role('heading',name='Psicanálise',exact=True,level=1)).to_be_visible()
    expect(page.get_by_text('Não é terapia ou diagnóstico',exact=False)).to_be_visible()
    page.goto(base+'/fazer/')
    page.get_by_label('Buscar atividades').fill('três quadros')
    page.locator('.activity-gallery a.act-explore[href="/conteudo/act-oficina-educacao-1/"]').click()
    expect(page.get_by_text('Próximas ideias escolhidas pela IA')).to_be_visible()
    expect(page.get_by_text('Materiais:',exact=False).first).to_be_visible()
    b.close()
print('OK: Educação, Psicanálise e recomendações dentro da atividade.')
