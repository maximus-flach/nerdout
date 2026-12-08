// Gera os metadados das atividades (título curto + ordem nas pranchas) e os roteiros das pranchas.
// Uso: node scripts/atividades/build.mjs
import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '../..');
const catalog = JSON.parse(fs.readFileSync(path.join(root, 'src/data/catalog.json'), 'utf8'));
const interests = Object.fromEntries(catalog.interests.map((i) => [i.slug, i]));
const acts = catalog.items.filter((i) => i.kind === 'activity');
const shorts = Object.fromEntries(fs.readFileSync(path.join(root, 'scripts/atividades/titulos.txt'), 'utf8')
  .split(/\r?\n/).filter(Boolean).map((l) => { const [k, v] = l.split('|'); return ['act-' + k.trim(), v.trim()]; }));

const missing = acts.filter((a) => !shorts[a.id]).map((a) => a.id);
const extra = Object.keys(shorts).filter((k) => !acts.some((a) => a.id === k));
if (missing.length || extra.length) { console.error('Sem título curto:', missing, 'Sobrando:', extra); process.exit(1); }

const meta = {};
acts.forEach((a, i) => { meta[a.id] = { short: shorts[a.id], n: i + 1, sheet: Math.floor(i / 6) + 1, slot: (i % 6) + 1 }; });
fs.writeFileSync(path.join(root, 'src/data/activity-meta.json'), JSON.stringify(meta, null, 0) + '\n');

const imagesFile = path.join(root, 'src/data/activity-images.json');
if (!fs.existsSync(imagesFile)) fs.writeFileSync(imagesFile, '[]\n');

const STYLE = `Estilo NerdOut: ilustração editorial plana, formas geométricas simples e sólidas, contornos pretos grossos e firmes, leve textura de grão de papel. Paleta: grafite escuro #16141f, creme #f6f0e4 e roxo #8a02fc como acento, mais no máximo UMA cor de apoio ligada ao tema. Objetos e cenários em destaque, câmera levemente de cima. Pessoas, se aparecerem, só como mãos ou silhuetas simples sem rosto. SEM nenhum texto, letra, número, logotipo ou marca d'água. NÃO usar personagem de mascote.`;
const LAYOUT = `Gere UMA imagem horizontal 1536×1024 dividida em uma grade de 2 colunas × 3 linhas (6 painéis iguais, cada um bem mais largo que alto), separados por faixas brancas finas e retas. Cada painel é uma ilustração independente, com o assunto principal centralizado e respiro nas laterais (as bordas esquerda e direita de cada painel podem ser cortadas). Ordem dos painéis: da esquerda para a direita, de cima para baixo (1 2 / 3 4 / 5 6).`;

const outDir = path.join(root, 'scripts/atividades/pranchas');
fs.rmSync(outDir, { recursive: true, force: true }); fs.mkdirSync(outDir, { recursive: true });
const sheets = Math.ceil(acts.length / 6);
const index = ['# Pranchas das atividades', '', `${acts.length} atividades em ${sheets} pranchas de 6.`, '', 'Fluxo: cole o prompt da prancha no ChatGPT → salve a imagem como `scripts/atividades/entrada/prancha-NN.png` → rode `uv run --with pillow python scripts/atividades/recortar.py`.', ''];
for (let p = 1; p <= sheets; p++) {
  const group = acts.slice((p - 1) * 6, p * 6);
  const nn = String(p).padStart(2, '0');
  const lines = [`# Prancha ${nn}`, '', '```', LAYOUT, '', STYLE, '', 'Painéis:'];
  group.forEach((a, i) => {
    const cat = interests[a.interests[0]]?.name ?? '';
    lines.push(`${i + 1}. ${shorts[a.id]} — cena: ${a.title}${a.materials ? ` (materiais: ${a.materials})` : ''}. Tema: ${cat}.`);
  });
  if (group.length < 6) lines.push(`${group.length + 1}-6. Painéis vazios em creme liso.`);
  lines.push('```', '', 'Arquivos gerados:', ...group.map((a, i) => `- painel ${i + 1} → public/art/atividades/${a.id}.webp`));
  fs.writeFileSync(path.join(outDir, `prancha-${nn}.md`), lines.join('\n') + '\n');
  index.push(`- [Prancha ${nn}](prancha-${nn}.md): ${group.map((a) => shorts[a.id]).join(' · ')}`);
}
fs.writeFileSync(path.join(outDir, 'README.md'), index.join('\n') + '\n');
fs.writeFileSync(path.join(root, 'scripts/atividades/ordem.json'), JSON.stringify(acts.map((a) => a.id), null, 0) + '\n');
console.log(`ok: ${acts.length} atividades, ${sheets} pranchas`);
