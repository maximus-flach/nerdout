// Gera public/art/tocha-camadas.svg: tocha em camadas nomeadas + quadros-chave de cada animação e cores por nível, para editar no Figma.
import fs from 'node:fs';
const FLAME=[["#8a02fc","#b66dff","#ffffff"],["#9b2cff","#c98bff","#ffffff"],["#6d3bff","#8fb4ff","#ffffff"],["#3f6bff","#7fd3ff","#ffffff"],["#1fa5c9","#7ff0d8","#ffffff"],["#21b36b","#b8f56d","#ffffff"],["#e0b100","#ffe066","#fffbe6"],["#ff8a00","#ffc24d","#fff4d6"],["#ff4d2e","#ffa04d","#fff0d6"],["#ffb21d","#fff0a0","#ffffff"]];
const RANKS=["Centelha","Curioso","Explorador","Desbravador","Investigador","Conector","Inventor","Pioneiro","Farol","Lenda NerdOut"];
const torch=(id,{f=FLAME[0],flame=1,smoke=0,sparks=0,ember=0,sleep=false}={})=>`<g id="${id}">
  <g id="${id}-cabo"><path d="M25 54h14l-4 40h-6z" fill="#4b0a86"/><path d="M27 66h10M28 76h8" stroke="#b66dff" stroke-width="2.5"/></g>
  ${ember?`<g id="${id}-brasas"><ellipse cx="32" cy="45" rx="11" ry="3" fill="${f[0]}" opacity="${ember}"/></g>`:''}
  ${sleep?`<path id="${id}-contorno" d="M32 12c3 9 12 13 12 22 0 5-4 8-12 8s-12-3-12-8c0-9 9-13 12-22Z" fill="none" stroke="#1d1830" stroke-opacity=".45" stroke-width="2" stroke-dasharray="4 4"/>`:
  `<g id="${id}-chama" transform="translate(32 45) scale(${flame}) translate(-32 -45)"><path id="${id}-chama-externa" d="M32 2c3 11 17 17 17 30 0 8-7 13-17 13s-17-5-17-13c0-7 5-10 7-17 3 3 4 5 5 8 4-6 6-12 5-21Z" fill="${f[0]}"/><path id="${id}-chama-interna" d="M33 17c2 7 9 10 9 18 0 6-4 9-10 9s-10-4-10-9c0-4 3-6 4-10l4 4c2-4 3-7 3-12Z" fill="${f[1]}"/><path id="${id}-nucleo" d="M32 29c1 4 5 5 5 10 0 3-2 5-5 5s-5-2-5-5c0-4 4-6 5-10Z" fill="${f[2]}"/></g>`}
  <g id="${id}-copa"><path d="M16 44h32l-5 13H21z" fill="#8a02fc" stroke="#1d1830" stroke-width="2.5" stroke-linejoin="round"/></g>
  ${smoke?`<g id="${id}-fumaca" fill="#9a94ad" opacity=".7"><circle cx="30" cy="30" r="5"/><circle cx="34" cy="20" r="7"/><circle cx="31" cy="8" r="9" opacity=".5"/></g>`:''}
  ${sparks?`<g id="${id}-faiscas" fill="${f[1]}">${[[-26,-30],[-14,-46],[0,-54],[15,-44],[27,-28],[-31,-10],[31,-8]].map(([x,y],i)=>`<circle cx="${32+x*.8}" cy="${26+y*.6}" r="${i%2?2:3}"/>`).join('')}</g>`:''}
</g>`;
const frames=[['acender-1',{flame:.2,sparks:0}],['acender-2',{flame:1.15,sparks:1}],['chama-viva',{}],['quase-apagando',{flame:.5,ember:1}],['apagar-1',{flame:.6,ember:1}],['apagar-2',{sleep:true,smoke:1,ember:.4}],['reacender-1',{sleep:true,ember:1,sparks:1}],['faiscas',{flame:1.3,sparks:1}],['subir-de-nivel',{f:FLAME[2],flame:1.2,sparks:1}],['dormindo',{sleep:true}]];
const W=110;let x=20;const parts=[];
parts.push(`<text x="20" y="30" font-family="sans-serif" font-size="18" font-weight="700" fill="#f6f0e4">Tocha NerdOut — camadas e quadros-chave</text>`);
parts.push(`<g transform="translate(20 50) scale(2.2)">${torch('tocha-base')}</g><text x="20" y="290" font-family="sans-serif" font-size="12" fill="#f6f0e4">base (editar aqui)</text>`);
x=200;frames.forEach(([n,o],i)=>{const cx=x+(i%5)*W,cy=60+Math.floor(i/5)*150;parts.push(`<g transform="translate(${cx} ${cy}) scale(1.2)">${torch('quadro-'+n,o)}</g><text x="${cx}" y="${cy+135}" font-family="sans-serif" font-size="11" fill="#f6f0e4">${n}</text>`);});
RANKS.forEach((r,i)=>{const cx=20+i*W,cy=380;parts.push(`<g transform="translate(${cx} ${cy})">${torch('nivel-'+(i+1),{f:FLAME[i]})}</g><text x="${cx}" y="${cy+112}" font-family="sans-serif" font-size="11" fill="#f6f0e4">${r}</text>`);});
const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="1140" height="520" viewBox="0 0 1140 520"><rect id="fundo" width="1140" height="520" fill="#16141f"/>${parts.join('\n')}</svg>\n`;
fs.writeFileSync(new URL('../public/art/tocha-camadas.svg',import.meta.url),svg);console.log('ok',svg.length);
