"""Recorta pranchas 2x3 (1536x1024) em WebP 640x360 por atividade e atualiza src/data/activity-images.json.

Uso (na pasta app/):
  uv run --with pillow python scripts/atividades/recortar.py            # todas as pranchas em entrada/
  uv run --with pillow python scripts/atividades/recortar.py 7 12       # só as pranchas 07 e 12
Coloque as imagens como scripts/atividades/entrada/prancha-NN.png (ou .jpg/.webp).
"""
import json, re, sys
from pathlib import Path
from PIL import Image, ImageChops

APP = Path(__file__).resolve().parents[2]
ENTRADA = APP / 'scripts/atividades/entrada'
SAIDA = APP / 'public/art/atividades'
ORDEM = json.loads((APP / 'scripts/atividades/ordem.json').read_text(encoding='utf-8'))
MANIFEST = APP / 'src/data/activity-images.json'
W, H, MAX_BYTES = 640, 360, 100_000

def trim_gutter(cell: Image.Image) -> Image.Image:
    """Remove faixas brancas/claras nas bordas do painel."""
    bg = Image.new('RGB', cell.size, (255, 255, 255))
    diff = ImageChops.difference(cell.convert('RGB'), bg).convert('L').point(lambda v: 255 if v > 28 else 0)
    box = diff.getbbox()
    return cell.crop(box) if box and (box[2] - box[0]) > cell.width * .6 and (box[3] - box[1]) > cell.height * .6 else cell

def cover(img: Image.Image) -> Image.Image:
    """Corta no centro para 16:9 e redimensiona para 640x360."""
    r = W / H
    if img.width / img.height > r:
        nw = round(img.height * r); x = (img.width - nw) // 2; img = img.crop((x, 0, x + nw, img.height))
    else:
        nh = round(img.width / r); y = (img.height - nh) // 2; img = img.crop((0, y, img.width, y + nh))
    return img.resize((W, H), Image.LANCZOS)

def save_webp(img: Image.Image, dest: Path) -> int:
    for q in (82, 76, 70, 64, 58, 50):
        img.save(dest, 'WEBP', quality=q, method=6)
        if dest.stat().st_size <= MAX_BYTES: break
    return dest.stat().st_size

def main():
    SAIDA.mkdir(parents=True, exist_ok=True)
    wanted = {int(a) for a in sys.argv[1:]}
    files = sorted(p for p in ENTRADA.glob('prancha-*.*') if p.suffix.lower() in ('.png', '.jpg', '.jpeg', '.webp'))
    if not files: print('Nenhuma prancha em', ENTRADA); return
    have = set(json.loads(MANIFEST.read_text(encoding='utf-8'))) if MANIFEST.exists() else set()
    for f in files:
        m = re.match(r'prancha-(\d+)', f.stem)
        if not m: continue
        n = int(m.group(1))
        if wanted and n not in wanted: continue
        sheet = Image.open(f).convert('RGB')
        cw, ch = sheet.width / 2, sheet.height / 3
        for slot in range(6):
            i = (n - 1) * 6 + slot
            if i >= len(ORDEM): break
            col, row = slot % 2, slot // 2
            cell = sheet.crop((round(col * cw), round(row * ch), round((col + 1) * cw), round((row + 1) * ch)))
            out = cover(trim_gutter(cell))
            size = save_webp(out, SAIDA / f'{ORDEM[i]}.webp')
            have.add(ORDEM[i])
            print(f'prancha {n:02d} painel {slot + 1} → {ORDEM[i]}.webp ({size // 1024} KB)')
    MANIFEST.write_text(json.dumps(sorted(have)) + '\n', encoding='utf-8')
    print(f'{len(have)} de {len(ORDEM)} atividades com imagem definitiva.')

if __name__ == '__main__':
    main()
