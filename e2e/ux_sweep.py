"""Varredura de UX/bugs: captura todas as rotas do site (390 e 1366) com um perfil realista, registra erros de JS,
erros de console, requisições quebradas (4xx/5xx de mesmo host), overflow horizontal, imagens quebradas e
quantas imagens/animações cada tela tem. Externos interceptados (nada real é chamado)."""
import json, sys
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
OUT = Path(sys.argv[1]); OUT.mkdir(parents=True, exist_ok=True)
BASE = "http://127.0.0.1:4173"
NOW = 1765580000000
STATE = {"v": 1, "onboardedAt": 1, "ageBand": "18+", "formats": ["activity", "book", "film"], "freeTime": "30 min a 1 h",
         "interests": {"astronomia": 1, "xadrez": 1, "violao": 1, "culinaria": 1},
         "items": {"wd-q105694930": {"status": "done", "updatedAt": NOW, "doneAt": NOW}, "act-astronomia-2": {"status": "started", "updatedAt": NOW}},
         "log": [{"id": "wd-q105694930", "status": "done", "at": NOW}], "personalization": {"version": 1, "timezone": "America/Sao_Paulo"}}
ROUTES = ["/", "/explorar/", "/fazer/", "/missoes/", "/biblioteca/", "/perfil/", "/praticar/", "/wrapped/", "/mapa/", "/trilha/", "/guia/", "/planos/", "/piloto/",
          "/ficha/", "/tema/?q=vulcões", "/interesse/astronomia/", "/conteudo/wd-q105694930/", "/conteudo/act-astronomia-2/", "/u/?nome=ninguem", "/entrar/", "/creditos/",
          "/legal/privacidade/", "/comunidade/"]
report = []
with sync_playwright() as p:
    b = p.chromium.launch(channel="msedge", headless=True, args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    for w in (390, 1366):
        c = b.new_context(viewport={"width": w, "height": 900})
        c.route("**/*", lambda r: r.continue_() if urlsplit(r.request.url).hostname == "127.0.0.1" else r.fulfill(status=503, headers={"access-control-allow-origin": "*"}))
        c.add_init_script("if(!localStorage.getItem('nerdout:v1'))localStorage.setItem('nerdout:v1'," + json.dumps(json.dumps(STATE)) + ")")
        for r in ROUTES:
            pg = c.new_page(); errs, cons, bad = [], [], []
            pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
            pg.on("console", lambda m: cons.append(m.text[:160]) if m.type == "error" and "503" not in m.text and "Failed to load resource" not in m.text else None)
            pg.on("response", lambda resp: bad.append(f"{resp.status} {resp.url[-80:]}") if urlsplit(resp.url).hostname == "127.0.0.1" and resp.status >= 400 else None)
            try:
                pg.goto(BASE + r, wait_until="networkidle", timeout=45000)
            except Exception as e:
                errs.append("goto: " + str(e)[:120])
            pg.wait_for_timeout(4500)
            m = pg.evaluate("""() => {
              const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2; };
              const imgs = [...document.images].filter(vis);
              const broken = imgs.filter(i => i.complete && i.naturalWidth === 0).map(i => i.currentSrc.slice(-60));
              let anim = 0; for (const el of document.querySelectorAll('main *')) { const s = getComputedStyle(el); if ((s.animationName && s.animationName !== 'none') || (s.transitionDuration && s.transitionDuration !== '0s')) anim++; }
              const canv = [...document.querySelectorAll('canvas, svg')].filter(vis).length;
              const text = (document.querySelector('main')?.innerText || '').length;
              return { imgs: imgs.length, broken, anim, canv, text, overflow: document.documentElement.scrollWidth > innerWidth + 1, h: document.documentElement.scrollHeight };
            }""")
            name = r.strip("/").replace("/", "_").replace("?", "_").replace("=", "-") or "inicio"
            pg.screenshot(path=str(OUT / f"{name}-{w}.png"), full_page=w == 390 and m["h"] < 9000)
            report.append({"route": r, "w": w, **m, "errors": errs, "console": cons[:3], "bad": bad[:3]})
            pg.close()
        c.close()
    b.close()
(OUT / "report.json").write_text(json.dumps(report, ensure_ascii=False, indent=1), encoding="utf-8")
for x in report:
    flag = ("ERR " if x["errors"] or x["bad"] or x["broken"] or x["overflow"] or x["console"] else "    ")
    print(flag, f'{x["w"]:>4} {x["route"]:<28} img={x["imgs"]:<3} anim={x["anim"]:<4} svg/canvas={x["canv"]:<3} texto={x["text"]:<6}', x["errors"][:1], x["bad"][:1], x["broken"][:1], "OVERFLOW" if x["overflow"] else "", x["console"][:1])
