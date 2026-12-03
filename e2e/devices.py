"""Checagem visual e de usabilidade em vários aparelhos: celular, tablet (retrato/paisagem), notebook e desktop."""
from playwright.sync_api import sync_playwright
import sys, os, json
BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:4173"
OUT = os.path.join(os.environ.get("TMPDIR", "."), "nerd", "devices")
os.makedirs(OUT, exist_ok=True)
DEVICES = {
    "celular": dict(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True),
    "celular-pequeno": dict(viewport={"width": 360, "height": 740}, device_scale_factor=2, is_mobile=True, has_touch=True),
    "tablet": dict(viewport={"width": 820, "height": 1180}, device_scale_factor=2, is_mobile=True, has_touch=True),
    "tablet-paisagem": dict(viewport={"width": 1180, "height": 820}, device_scale_factor=1, is_mobile=True, has_touch=True),
    "notebook": dict(viewport={"width": 1366, "height": 768}, device_scale_factor=1),
    "desktop": dict(viewport={"width": 1920, "height": 1080}, device_scale_factor=1),
}
_cat = json.load(open(os.path.join(os.path.dirname(__file__), "..", "src", "data", "catalog.json"), encoding="utf-8"))
_film = next(i["id"] for i in _cat["items"] if i["kind"] == "film" and "astronomia" in i["interests"])
_book = next(i["id"] for i in _cat["items"] if i["kind"] == "book" and "astronomia" in i["interests"])
PAGES = [("home", "/"), ("kit", "/interesse/astronomia/"), ("detalhe", f"/conteudo/{_film}/"),
         ("tema", "/tema/?q=Vikings"), ("explorar", "/explorar/"), ("fazer", "/fazer/"), ("biblioteca", "/biblioteca/"), ("perfil", "/perfil/")]
STATE = {"v": 1, "onboardedAt": 1, "ageBand": "18+", "formats": ["book"], "freeTime": "1 a 2 h",
         "interests": {"astronomia": 1, "minecraft": 1, "xadrez": 1}, "requested": [], "items": {_book: {"status": "started", "updatedAt": 1}},
         "history": [{"slug": "astronomia", "at": 1}], "topics": {"Vikings": {"title": "Vikings", "at": 1}}, "topicHistory": [], "ext": {}, "log": []}
problems = []
with sync_playwright() as p:
    b = p.chromium.launch(channel="msedge")
    for dname, opts in DEVICES.items():
        ctx = b.new_context(**opts)
        ctx.add_init_script(f"localStorage.setItem('nerdout:v1', {json.dumps(json.dumps(STATE))})")
        pg = ctx.new_page()
        errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
        for pname, path in PAGES:
            pg.goto(BASE + path)
            if pname == "tema": pg.wait_for_selector("text=Puxe o fio", timeout=45000)
            pg.wait_for_load_state("networkidle"); pg.wait_for_timeout(700)
            r = pg.evaluate("""() => {
              const vw = document.documentElement.clientWidth;
              const over = document.documentElement.scrollWidth - vw;
              // alvos de toque pequenos (< 40px de altura) entre botões e links visíveis
              const small = [...document.querySelectorAll('main a, main button, nav a, input')].filter(el => {
                const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
                if (!r.width || cs.visibility === 'hidden' || el.closest('.tape-wrap') || el.closest('p')) return false;
                return r.height < 40 && r.width < 300;
              }).map(el => (el.innerText || el.getAttribute('aria-label') || el.tagName).trim().slice(0, 30));
              // conteúdo cortado: elementos que vazam a largura da tela
              const clipped = [...document.querySelectorAll('main *')].filter(el => { const r = el.getBoundingClientRect(); return r.right > vw + 2 && !el.closest('.rail') && !el.closest('.tape-wrap') && !el.closest('.no-scrollbar'); }).length;
              const topnav = !!document.querySelector('header.sticky') && getComputedStyle(document.querySelector('header.sticky')).display !== 'none';
              const bottomnav = [...document.querySelectorAll('nav.fixed')].some(n => getComputedStyle(n).display !== 'none');
              return { over, small: [...new Set(small)].slice(0, 6), clipped, topnav, bottomnav };
            }""")
            if r["over"] > 0: problems.append(f"{dname}/{pname}: rolagem horizontal de {r['over']}px")
            if r["clipped"]: problems.append(f"{dname}/{pname}: {r['clipped']} elementos vazando a tela")
            if opts.get("has_touch") and r["small"]: problems.append(f"{dname}/{pname}: alvos de toque pequenos {r['small']}")
            wide = opts["viewport"]["width"] >= 768
            if wide != r["topnav"] or wide == r["bottomnav"]: problems.append(f"{dname}/{pname}: navegação errada (topo={r['topnav']}, baixo={r['bottomnav']})")
            pg.screenshot(path=f"{OUT}/{dname}-{pname}.png")
        if errs: problems.append(f"{dname}: erros JS {errs[:2]}")
        ctx.close()
    b.close()
print("\n".join(problems) if problems else "SEM PROBLEMAS")
print(OUT)
