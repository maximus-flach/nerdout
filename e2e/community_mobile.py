"""Fase 5 no app (versão web do Expo) com provedor interceptado: pessoas parecidas, agora não, seguir, conexões,
convite temático e cartão de missão temática. Reaproveita os dados falsos de e2e/community_ui.py do site.

    npx expo export --platform web ; npx serve dist -l 4180
    uv run --with playwright python ../app/e2e/community_mobile.py --screenshots <pasta>
"""
import argparse
import sys
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

sys.path.insert(0, str(Path(__file__).parent))
import community_ui as f  # noqa: E402

f.STATE.update({"onboardedAt": 1, "formats": ["activity"], "freeTime": "30 min a 1 h"})


def run(browser, base, shots):
    f.calls.clear()
    ctx = f.context(browser, 390)
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(base + "pessoas")
    aff = page.get_by_test_id("affinity")
    expect(aff).to_be_visible(timeout=30000)
    expect(aff.get_by_text("Bia", exact=True)).to_be_visible()
    expect(aff.get_by_text("✓ vocês dois: Cosmos")).to_be_visible()
    expect(aff.get_by_text("Futebol", exact=True)).to_be_visible()
    page.wait_for_timeout(1500)
    page.screenshot(path=str(shots / "rn-affinity.png"))
    aff.get_by_label("Agora não: Caio").click()
    expect(aff.get_by_text("Caio", exact=True)).to_have_count(0)
    expect(page.get_by_text("Mostrar ocultados (1)")).to_be_visible()
    aff.get_by_label("Seguir").click()
    expect(aff.get_by_text("✓ Seguindo")).to_be_visible()
    assert ("social", "follow", {"username": "bia"}) in f.calls and ("community", "affinity_dismiss", {"username": "caio"}) in f.calls

    page.goto(base + "perfil")
    con = page.get_by_test_id("connections")
    expect(con).to_be_visible(timeout=30000)
    expect(con.get_by_label("@bia, vocês se seguem, 2 em comum")).to_be_attached()
    page.wait_for_timeout(1500)
    con.scroll_into_view_if_needed(); page.wait_for_timeout(800)
    con.screenshot(path=str(shots / "rn-connections.png"))

    # rota dinâmica: navega pelo app (o export estático não tem /u/bia)
    page.goto(base + "pessoas")
    page.get_by_test_id("affinity").get_by_label("Perfil de @bia").click()
    page.get_by_text("Convidar para missão", exact=True).click()
    expect(page.get_by_label("Xadrez", exact=True)).to_be_visible(timeout=20000)
    page.get_by_label("Xadrez", exact=True).click()
    expect(page.get_by_text("5 conclusões ou práticas")).to_be_visible()
    page.wait_for_timeout(600)
    page.screenshot(path=str(shots / "rn-quest-theme.png"), full_page=True)
    page.get_by_text("Enviar convite", exact=True).click()
    expect(page.get_by_text("Convite enviado", exact=False)).to_be_visible()
    sent = [c for c in f.calls if c[1] == "quest_invite_theme"]
    assert sent and sent[0][2]["theme"] == "xadrez", sent

    page.goto(base + "missoes")
    expect(page.get_by_text("Vale concluir ou praticar Xadrez.")).to_be_visible(timeout=30000)
    expect(page.get_by_text("◆ Xadrez")).to_be_visible()
    page.get_by_text("Vale concluir ou praticar Xadrez.").scroll_into_view_if_needed(); page.wait_for_timeout(800)
    page.screenshot(path=str(shots / "rn-quest-card.png"))
    assert not errors, errors
    print("PASS app (web do Expo) 390px: afinidade, agora não, seguir, conexões, convite temático, cartão temático")
    ctx.close()


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--base", default="http://127.0.0.1:4180/")
    ap.add_argument("--screenshots", default="e2e-shots")
    a = ap.parse_args()
    shots = Path(a.screenshots); shots.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        b = p.chromium.launch(channel="msedge", headless=True)
        run(b, a.base, shots)
        b.close()
    print("Provedor interceptado: não valida a nuvem.")
