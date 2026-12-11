"""Image-first acceptance; local export only, all providers blocked."""
import json
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright,expect
OUT=Path('C:/Users/User/AppData/Local/hermes/cache/scratch/nerdout-visual-practice');OUT.mkdir(exist_ok=True,parents=True)
state={'v':1,'onboardedAt':1,'ageBand':'18+','interests':{'desenho':1}}
with sync_playwright() as p:
 browser=p.chromium.launch(channel='msedge',headless=True)
 for width in (390,1366):
  ctx=browser.new_context(viewport={'width':width,'height':1000},service_workers='block')
  ctx.route('**/*',lambda r:r.continue_() if urlsplit(r.request.url).hostname=='127.0.0.1' else r.fulfill(status=503,headers={'access-control-allow-origin':'*'}))
  ctx.add_init_script('if(!localStorage.getItem("nerdout:v1"))localStorage.setItem("nerdout:v1",'+json.dumps(json.dumps(state))+');')
  page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto('http://127.0.0.1:4183/')
  heading=page.get_by_role('heading',level=1);expect(heading).to_contain_text('O que vamos')
  expect(page.get_by_role('heading',name='Descoberta do dia',exact=False)).to_be_visible()
  if page.get_by_role('button',name='Entendi',exact=True).is_visible():page.get_by_role('button',name='Entendi',exact=True).click()
  title_box=heading.bounding_box();daily_box=page.get_by_role('heading',name='Descoberta do dia',exact=False).bounding_box()
  if width>=1024:assert title_box['x']+title_box['width']<=daily_box['x'] and abs(title_box['y']-daily_box['y'])<160,(title_box,daily_box)
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
  page.screenshot(path=str(OUT/f'home-restored-{width}.png'),full_page=False)
  page.goto('http://127.0.0.1:4183/praticar/');page.get_by_role('button',name='Iniciar sessão',exact=True).wait_for()
  expect(page.get_by_text('America/Sao_Paulo',exact=False)).to_have_count(0)
  expect(page.get_by_text('Sem base suficiente',exact=False)).to_have_count(0)
  expect(page.locator('.practice-art img').first).to_be_visible()
  assert page.locator('.practice-stat-photo').count()==4
  page.screenshot(path=str(OUT/f'choose-{width}.png'),full_page=True)
  page.get_by_role('button',name='Iniciar sessão',exact=True).click()
  expect(page.locator('.practice-dial')).to_be_visible()
  assert page.locator('.practice-clock-photo').evaluate('(e)=>getComputedStyle(e).animationName')!='none'
  assert page.locator('.practice-clock-photo img').evaluate('(e)=>e.complete && e.naturalWidth>0')
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
  page.screenshot(path=str(OUT/f'timer-{width}.png'),full_page=False)
  page.emulate_media(reduced_motion='reduce')
  assert page.locator('.practice-clock-photo').evaluate('(e)=>getComputedStyle(e).animationName')=='none'
  page.get_by_role('button',name='Pausar',exact=True).click()
  expect(page.get_by_role('button',name='Retomar',exact=True)).to_be_visible()
  assert not errors,errors
  ctx.close()
 browser.close()
print('PASS image-first UI: technical date/timezone and comparison removed, real artwork, photo metrics, animated timer, reduced-motion, pause, no overflow at 390/1366.')
print(OUT)
