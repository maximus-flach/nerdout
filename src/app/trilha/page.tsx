"use client";
import {Suspense} from 'react';
import {useSearchParams} from 'next/navigation';
import Link from 'next/link';
import {getInterest,getItem} from '@/lib/catalog';
import {useAppState} from '@/lib/store';
import {allowedInterest,allowedItem} from '@/lib/reco';
import {ItemRow} from '@/components/Cards';
function Trail(){const q=useSearchParams();const s=useAppState();if(!s)return <p>Carregando…</p>;const t=getInterest(q.get('tema')??Object.keys(s.interests)[0]??'');if(!t||!allowedInterest(t,s))return <Link href="/explorar/">Escolha primeiro um interesse em Explorar.</Link>;const ids=[...(t.sections.read??[]),...(t.sections.video??[]),...(t.sections.book??[]),...(t.sections.activity??[])];const all=ids.map(getItem).filter(x=>x&&allowedItem(x,s));const first=all.find(x=>x!.kind!=='activity');const activities=all.filter(x=>x!.kind==='activity').slice(0,3);const steps=[...(first?[first]:[]),...activities];return <main className="space-y-6"><h1 className="display text-5xl">Primeiros passos: {t.name}</h1><p>Uma sequência introdutória do catálogo, não uma trilha Premium personalizada de 30 dias. Adapte o ritmo e confira tempo, materiais e segurança em cada etapa.</p><ol className="space-y-5">{steps.map((item,n)=><li key={item!.id}><p className="label mb-2">Etapa {n+1}</p><ItemRow item={item!}/></li>)}</ol><Link href={`/interesse/${t.slug}/`} className="inline-flex min-h-11 underline">Ver kit completo</Link></main>}
export default function Page(){return <Suspense fallback={<p>Carregando…</p>}><Trail/></Suspense>}
