"""Quarto 3D no Edge (WebGL por SwiftShader): galeria de todos os modelos, edição, compatibilidade, visitante e vazamento de GPU.

Só usa dados de TESTE no localStorage do navegador do Playwright e um provedor falso (rota interceptada) para o visitante.
Nada é gravado em conta real: a rota de salvar é interceptada e só contada.

    npm run build
    python -m http.server 4173 --directory out      # a partir da raiz do app
    python e2e/room3d.py --screenshots C:/Users/User/AppData/Local/hermes/cache/scratch/room3d
"""

import argparse
import json
import re
import time
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

PELE = "wd-q105694930"  # série "Pelé" (futebol → bola)
BOOK = "ab-1287216052"  # um livro qualquer → conquista "livro"
NOW = int(time.time() * 1000)
STATE = {
    "v": 1, "onboardedAt": 1, "ageBand": "18+", "formats": ["activity"], "freeTime": "30 min a 1 h",
    "interests": {"futebol": 1}, "requested": [], "history": [], "topics": {}, "topicHistory": [], "ext": {}, "guideFeedback": {},
    "items": {PELE: {"status": "done", "updatedAt": NOW, "doneAt": NOW}, BOOK: {"status": "done", "updatedAt": NOW, "doneAt": NOW}},
    "log": [{"id": PELE, "status": "done", "at": NOW}, {"id": BOOK, "status": "done", "at": NOW}],
}
# layout salvo pela versão antiga (só tipos antigos, campos antigos): precisa abrir igualzinho
OLD = {
    "v": 1, "wall": "#e9b9a0", "wallTex": "tijolo", "floor": "#a5683f", "floorTex": "madeira", "mood": "dia", "led": "#b66dff",
    "items": [
        {"id": "d1", "t": "tapete", "x": .3, "z": .4, "r": 0, "c": 0}, {"id": "d2", "t": "cama", "x": .9, "z": -1.7, "r": 0, "c": 0},
        {"id": "d3", "t": "criado", "x": -.3, "z": -2.6, "r": 0, "c": 0}, {"id": "d5", "t": "abajur", "x": -.3, "z": -2.6, "r": 0, "c": 0, "y": .55},
        {"id": "d7", "t": "escrivaninha", "x": -2.55, "z": -.6, "r": 1, "c": 0}, {"id": "d8", "t": "cadeira", "x": -1.9, "z": -.6, "r": 3, "c": 0},
        {"id": "d9", "t": "vaso", "x": 2.55, "z": -2.5, "r": 0, "c": 0}, {"id": "d11", "t": "janela", "x": 0, "z": 0, "r": 0, "c": 0, "w": "l", "y": 1.6},
        {"id": "d12", "t": "quadro", "x": 1, "z": 0, "r": 0, "c": 0, "w": "b", "y": 1.9}, {"id": "d13", "t": "estante", "x": -2.75, "z": 1.6, "r": 1, "c": 0},
        {"id": "d15", "t": "luzinhas", "x": .6, "z": 0, "r": 0, "c": 0, "w": "b", "y": 2.7}, {"id": "d16", "t": "pufe", "x": 1.6, "z": 1.6, "r": 0, "c": 1},
        {"id": "d17", "t": "caixas", "x": -2.55, "z": -.9, "r": 1, "c": 0, "y": .78},
        {"id": "m1", "t": "m-bola", "ref": PELE, "x": 1.4, "z": .9, "r": 0, "c": 0},
        {"id": "a1", "t": "c-livro", "x": -1.2, "z": -2.6, "r": 0, "c": 0},
    ],
}
ARGS = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]


def seed(page, layout=OLD):
    page.add_init_script(
        "if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1');"
        f"localStorage.setItem('nerdout:v1', {json.dumps(json.dumps(STATE))});"
        f"localStorage.setItem('nerdout:room', {json.dumps(json.dumps(layout))}); }}"
    )


def room_data(page, key):
    page.wait_for_function(f"() => document.querySelector('.room3d')?.dataset.{key}", timeout=60000)
    return json.loads(page.locator(".room3d").get_attribute(f"data-{key}"))


def stored(page):
    return json.loads(page.evaluate("localStorage.getItem('nerdout:room:guest') ?? localStorage.getItem('nerdout:room')"))


def click_obj(page, oid):
    pos = room_data(page, "objs")[oid]
    box = page.locator(".room3d canvas").bounding_box()
    page.mouse.click(box["x"] + pos[0], box["y"] + pos[1])
    return box["x"] + pos[0], box["y"] + pos[1]


def settle(page, frames=40):
    page.evaluate(f"() => new Promise(r => {{ let n = 0; const f = () => ++n >= {frames} ? r() : requestAnimationFrame(f); f(); }})")


def gallery(browser, base, shots):
    page = browser.new_page(viewport={"width": 1366, "height": 900})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(base + "quarto-lab/?galeria", wait_until="domcontentloaded")
    summary = page.locator("[data-testid=lab-summary]")
    page.wait_for_function("() => { const s = JSON.parse(document.querySelector('[data-testid=lab-summary]')?.dataset.summary || '{}'); return s.models && s.inspected === s.models; }", timeout=180000)
    s = json.loads(summary.get_attribute("data-summary"))
    assert s["empty"] == 0 and s["nonFinite"] == 0 and s["fallback"] == 0, s
    page.wait_for_function(f"() => document.querySelectorAll('img[data-thumb]').length >= {s['models']}", timeout=300000)
    # cada miniatura precisa ter pixels desenhados (modelo visível, não um quadrado vazio)
    blank = page.evaluate("""() => [...document.querySelectorAll('img[data-thumb]')].filter(img => {
        const c = document.createElement('canvas'); c.width = c.height = 48; const x = c.getContext('2d'); x.drawImage(img, 0, 0, 48, 48);
        const d = x.getImageData(0, 0, 48, 48).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 20) n++; return n < 40;
    }).map(img => img.dataset.thumb)""")
    assert not blank, blank
    page.screenshot(path=str(shots / "gallery-contact-sheet.png"), full_page=True)
    assert not errors, errors
    print(f"PASS galeria: {s['models']} modelos, 0 vazios, 0 geometria inválida, {s['models']} miniaturas com pixels; máx {s['maxMeshes']} malhas / {s['maxTris']} triângulos por modelo")
    page.close()
    return s


def owner(browser, base, shots, width, height):
    page = browser.new_page(viewport={"width": width, "height": height})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("dialog", lambda d: d.accept())
    seed(page)
    page.goto(base + "quarto-lab/", wait_until="domcontentloaded")
    expect(page.locator(".room3d canvas")).to_be_visible(timeout=60000)
    objs = room_data(page, "objs")
    assert {i["id"] for i in OLD["items"]} <= set(objs), set(i["id"] for i in OLD["items"]) - set(objs)
    settle(page)
    page.screenshot(path=str(shots / f"room-view-{width}.png"))
    info0 = room_data(page, "info")
    print(f"INFO {width}px vista: {info0}")

    # lembrança: tocar no objeto 3D mostra o motivo exato (série Pelé → futebol)
    click_obj(page, "m1")
    reason = page.locator("[data-testid=room-reason]")
    expect(reason).to_contain_text("Pelé", timeout=10000)
    expect(reason).to_contain_text("Futebol")
    expect(reason.get_by_role("link", name=re.compile("Ver o conteúdo"))).to_be_visible()
    if width == 1366:
        page.screenshot(path=str(shots / "room-memory-pele.png"))

    page.get_by_role("button", name="✎ Decorar quarto").click()
    # compatibilidade: um ajuste de ambiente salva o layout antigo sem perder id/posição de nada
    page.get_by_role("button", name="🌅 Entardecer").click()
    after = {i["id"]: i for i in stored(page)["items"]}
    for old in OLD["items"]:
        new = after[old["id"]]
        for k in ("t", "x", "z", "r", "ref", "w", "y"):
            assert new.get(k) == old.get(k), (old["id"], k, old.get(k), new.get(k))
    assert stored(page)["mood"] == "entardecer"

    # catálogo: busca + miniatura renderizada
    page.get_by_role("searchbox", name="Buscar no catálogo").fill("sofa")
    add = page.get_by_role("button", name="Adicionar Sofá", exact=True)
    expect(add).to_be_visible()
    expect(page.locator("[data-testid=room-catalog] img[data-thumb=sofa]")).to_be_visible(timeout=60000)
    n0 = len(stored(page)["items"])
    add.click()
    items = stored(page)["items"]
    assert len(items) == n0 + 1
    new = items[-1]
    assert new["t"] == "sofa"
    page.get_by_role("button", name="↻ Girar").click()
    assert stored(page)["items"][-1]["r"] == 1
    x0 = stored(page)["items"][-1]["x"]
    page.get_by_role("button", name="Mover para a esquerda").click()
    assert stored(page)["items"][-1]["x"] < x0
    page.get_by_role("button", name="Cor 2").click()
    assert stored(page)["items"][-1]["c"] == 1
    page.get_by_role("button", name="⧉ Duplicar").click()
    assert len(stored(page)["items"]) == n0 + 2
    page.get_by_role("button", name="✕ Tirar do quarto").click()
    assert len(stored(page)["items"]) == n0 + 1
    page.get_by_role("button", name="Desfazer").click()
    assert len(stored(page)["items"]) == n0 + 2
    page.get_by_role("button", name="Refazer").click()
    assert len(stored(page)["items"]) == n0 + 1

    # objeto de mesa vai para cima de um móvel com tampo
    page.get_by_role("searchbox", name="Buscar no catálogo").fill("luminaria de mesa")
    page.get_by_role("button", name="Adicionar Luminária de mesa").click()
    lamp = stored(page)["items"][-1]
    assert lamp["t"] == "luminaria-mesa" and lamp.get("y", 0) > .4, lamp
    page.get_by_role("button", name="fechar").click()

    # arrastar: seleciona no 3D e arrasta
    sid = new["id"]
    settle(page, 5)
    sx, sy = click_obj(page, sid)
    expect(page.get_by_role("region", name="Objeto selecionado")).to_be_visible()
    before = next(i for i in stored(page)["items"] if i["id"] == sid)
    page.mouse.move(sx, sy)
    page.mouse.down()
    page.mouse.move(sx - 40, sy + 30, steps=8)
    page.mouse.up()
    moved = next(i for i in stored(page)["items"] if i["id"] == sid)
    assert (moved["x"], moved["z"]) != (before["x"], before["z"]), (before, moved)
    page.get_by_role("button", name="fechar").click()

    page.get_by_role("button", name="Gamer neon").click()
    settle(page)
    page.screenshot(path=str(shots / f"room-edit-{width}.png"))
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"), width

    # vazamento de GPU: muitas edições (cria e desfaz objetos, troca cor) e os recursos voltam ao patamar
    settle(page)
    base_info = room_data(page, "info")
    for i in range(15):
        page.get_by_role("searchbox", name="Buscar no catálogo").fill("pufe gota")
        page.get_by_role("button", name="Adicionar Pufe gota").click()
        page.get_by_role("button", name="Cor 3").click()
        page.get_by_role("button", name="✕ Tirar do quarto").click()
    settle(page, 70)
    end_info = room_data(page, "info")
    print(f"INFO {width}px GPU antes/depois de 45 edições: geometrias {base_info['geometries']}→{end_info['geometries']}, texturas {base_info['textures']}→{end_info['textures']}")
    assert end_info["geometries"] <= base_info["geometries"] + 3 and end_info["textures"] <= base_info["textures"] + 2, (base_info, end_info)

    saved = stored(page)
    page.reload(wait_until="domcontentloaded")
    expect(page.locator(".room3d canvas")).to_be_visible(timeout=60000)
    page.wait_for_function("() => document.querySelector('.room3d')?.dataset.objs")
    assert stored(page) == saved
    assert set(room_data(page, "objs")) == {i["id"] for i in saved["items"]}

    # fora da tela a animação pausa
    page.evaluate("document.querySelector('.room3d').style.marginBottom = '3000px'")
    # OrbitControls consome wheel quando o mouse está sobre o canvas; role o documento diretamente.
    page.evaluate("window.scrollTo(0, document.documentElement.scrollHeight)")
    page.wait_for_function("() => document.querySelector('.room3d').dataset.running === 'false'", timeout=10000)
    assert not errors, errors
    print(f"PASS dono {width}px: layout antigo intacto, busca, adicionar/girar/mover/cor/duplicar/remover, desfazer/refazer, mesa, arrastar, ambiente, sem vazamento, recarregar, pausa fora da tela")
    page.close()
    return info0


def visitor(browser, base, shots):
    page = browser.new_page(viewport={"width": 1366, "height": 900})
    errors, saves = [], []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.route("**/rest/v1/rpc/nerdout_room_save*", lambda r: (saves.append(1), r.fulfill(status=403, body="{}")))
    page.route("**/rest/v1/rpc/nerdout_room", lambda r: r.fulfill(status=200, content_type="application/json", body=json.dumps({"allowed": True, "layout": OLD, "done": [{"id": PELE, "at": NOW}, {"id": BOOK, "at": NOW}], "quests_done": 0})))
    page.goto(base + "quarto-lab/?visita=teste", wait_until="domcontentloaded")
    expect(page.locator(".room3d canvas")).to_be_visible(timeout=60000)
    expect(page.get_by_role("button", name="✎ Decorar quarto")).to_have_count(0)
    x, y = click_obj(page, "m1")
    reason = page.locator("[data-testid=room-reason]")
    expect(reason).to_contain_text("essa pessoa assistiu à série")
    expect(reason).to_contain_text("Pelé")
    page.mouse.move(x, y)
    page.mouse.down()
    page.mouse.move(x - 60, y + 40, steps=8)
    page.mouse.up()
    settle(page, 35)
    assert not saves, "visitante tentou salvar"
    page.screenshot(path=str(shots / "room-visitor.png"))
    page.unroute("**/rest/v1/rpc/nerdout_room")
    page.route("**/rest/v1/rpc/nerdout_room", lambda r: r.fulfill(status=200, content_type="application/json", body=json.dumps({"allowed": False})))
    page.reload(wait_until="domcontentloaded")
    page.wait_for_timeout(2500)
    expect(page.locator(".room3d")).to_have_count(0)
    assert not errors, errors
    print("PASS visitante: sem edição, motivo da lembrança visível, nada salvo; quarto privado não aparece")
    page.close()


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--base", default="http://127.0.0.1:4173/")
    p.add_argument("--screenshots", required=True, type=Path)
    a = p.parse_args()
    base = a.base.rstrip("/") + "/"
    a.screenshots.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="msedge", args=ARGS)
        gallery(browser, base, a.screenshots)
        for w, h in ((1366, 900), (768, 1000), (390, 844)):
            owner(browser, base, a.screenshots, w, h)
        visitor(browser, base, a.screenshots)
        browser.close()


if __name__ == "__main__":
    main()
