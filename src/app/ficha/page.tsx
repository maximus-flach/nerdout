"use client";
import {Suspense} from 'react';
import {useSearchParams} from 'next/navigation';
import Link from 'next/link';
import {getItem} from '@/lib/catalog';
import {useAppState} from '@/lib/store';
import {allowedItem} from '@/lib/reco';
function Sheet(){const p=useSearchParams();const s=useAppState();const it=getItem(p.get('id')??'');if(!s)return <p>Carregando…</p>;if(!it||it.kind!=='activity'||!allowedItem(it,s))return <p>Atividade indisponível para este perfil.</p>;return <main className="print-sheet max-w-2xl space-y-5"><Link className="no-print inline-flex min-h-11 items-center underline" href="/fazer/">← Fazer</Link><p className="label">NerdOut · ficha sem tela</p><h1 className="display text-4xl">{it.title}</h1><p>{it.duration} · {it.cost}</p><p><b>Materiais:</b> {it.materials??'Confira os materiais necessários na descrição da atividade.'}</p><p className="leading-relaxed">{it.description||'Planeje a atividade, confira o local e os materiais e faça uma etapa de cada vez. Anote abaixo o que experimentou.'}</p>{s.ageBand!=='18+'&&<p>Combine com um responsável antes de usar ferramentas, cozinhar ou sair de casa.</p>}<div className="space-y-8 border-t pt-5"><p>O que vou experimentar:</p><p>O que percebi:</p><p>Meu próximo passo:</p></div><button className="no-print brut-roxo min-h-12 px-5" onClick={()=>window.print()}>Imprimir ficha</button><p className="no-print text-sm text-white/65">O diálogo de impressão também permite salvar em PDF, conforme o navegador.</p></main>}
export default function Page(){return <Suspense fallback={<p>Carregando…</p>}><Sheet/></Suspense>}
