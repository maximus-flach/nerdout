import fs from 'node:fs/promises';
import { env,pipeline } from '@huggingface/transformers';
import { performance } from 'node:perf_hooks';
env.cacheDir = './.next/model-cache';
const read = async p => JSON.parse(await fs.readFile(new URL(p,import.meta.url),'utf8'));
const {interests} = await read('../src/data/catalog.json');
const baseline = await read('../src/data/guide-index.json');
const cases = [
 ['Como os seres vivos viram fósseis?','paleontologia'],['Como os dinossauros desapareceram?','paleontologia'],['Como os planetas se formam?','astronomia'],['Quero aprender as regras de xadrez','xadrez'],['Por que as placas tectônicas se movem?','geologia'],['Como se preservam ossos no sedimento?','paleontologia'],['Quero cultivar verduras na minha varanda','jardinagem'],['Como fazer arte dobrando papel?','origami'],['Como tirar fotos melhores pelo celular?','fotografia'],['Como funciona uma rede neural?','inteligencia-artificial'],['Como aprender a cozinhar em casa?','culinaria'],['Quero entender o campeonato de carros de corrida','formula-1'],['Como começaram a construir pirâmides no Egito?','egito-antigo'],['Quero aprender a desenhar personagens em papel','desenho'],['Quero costurar minhas próprias roupas','costura-croche'],['texto sem sentido zzzz klmr',null],['Qual a segunda via do meu boleto de condomínio?',null],['Qual é o telefone da portaria do meu prédio?',null],['Quero observar pássaros no quintal','observacao-aves'],['Quero criar um jogo no computador','dev-jogos']
];
for (const [name,model,revision,bytes] of [['atual','Xenova/paraphrase-multilingual-MiniLM-L12-v2','2c4055b12046f11709e9df2c122e59ffbdc2f900',118308126],['leve','Xenova/all-MiniLM-L6-v2','main',null]]) {
 const start=performance.now(); const p=await pipeline('feature-extraction',model,{dtype:'q8',revision});
 const opts={pooling:'mean',normalize:true}; const vecs= name==='atual'?interests.map(x=>baseline[x.slug]):[];
 if(!vecs.length) for(let n=0;n<interests.length;n+=12) vecs.push(...(await p(interests.slice(n,n+12).map(x=>`${x.name}. ${x.kw}. ${x.why}`),opts)).tolist());
 const startQueries=performance.now(); const query=(await p(cases.map(x=>x[0]),opts)).tolist();
 const rows=cases.map(([text,target],n)=>{const ranked=interests.map((t,i)=>[t.slug,vecs[i].reduce((s,x,k)=>s+x*query[n][k],0)]).sort((a,b)=>b[1]-a[1]);const [top,score]=ranked[0];return {text,target,top,score:Number(score.toFixed(3)),correct:(score>=.38?top:null)===target};});
 console.log(JSON.stringify({name,bytes,setupMs:Math.round(startQueries-start),queryMs:Math.round(performance.now()-startQueries),correct:rows.filter(x=>x.correct).length,total:rows.length,rows})); await p.dispose();
}
