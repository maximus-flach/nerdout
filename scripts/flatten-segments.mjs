// Pós-build: o cliente do Next 16 pede os prefetches de segmento como arquivos "achatados"
// (ex.: /perfil/__next.perfil.__PAGE__.txt), mas o export grava em subpastas
// (/perfil/__next.perfil/__PAGE__.txt). Em hosts estáticos (GitHub Pages) isso gera 404.
// Este script cria as cópias achatadas.
import { readdirSync, statSync, copyFileSync } from "node:fs";
import { join, relative, dirname } from "node:path";

const OUT = new URL("../out/", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
let n = 0;

function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (!statSync(p).isDirectory()) continue;
    if (name.startsWith("__next.")) flatten(p, dirname(p));
    else walk(p);
  }
}
function flatten(segDir, parent) {
  const stack = [segDir];
  while (stack.length) {
    const d = stack.pop();
    for (const name of readdirSync(d)) {
      const p = join(d, name);
      if (statSync(p).isDirectory()) { stack.push(p); continue; }
      const flat = relative(parent, p).split(/[\\/]/).join(".");
      copyFileSync(p, join(parent, flat));
      n++;
    }
  }
}
walk(OUT);
console.log(`segment prefetch: ${n} arquivos achatados`);
