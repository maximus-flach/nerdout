"use client";
import { ScreenHero } from "@/components/ScreenHero";
import { useState } from 'react';
import Link from 'next/link';
import { getInterest, getItem, type Interest, type Item, type Kind } from '@/lib/catalog';
import { allowedInterest, allowedItem } from '@/lib/reco';
import { setState, useAppState } from '@/lib/store';
import { ItemTile } from '@/components/Cards';

export default function Guide() {
  const profile = useAppState();
  const [query, setQuery] = useState('');
  const [feedback, setFeedback] = useState(false);
  const [goal, setGoal] = useState('');
  const [status, setStatus] = useState<'idle'|'loading'|'done'|'error'>('idle');
  const [results, setResults] = useState<{ topic: Interest; item?: Item }[]>([]);
  async function ask(e: React.FormEvent) {
    e.preventDefault();
    const text = query.trim();
    if (!text || !goal || status === 'loading' || !profile) return;
    setStatus('loading'); setResults([]);
    try {
      const { rankTopics } = await import('@/lib/guide-model');
      const ranks = await rankTopics(text);
      const next: typeof results = [];
      for (const result of ranks) {
        if (result.score < .38 || result.score < ranks[0].score - .08 || next.length >= 1) break;
        const topic = getInterest(result.slug);
        if (!topic || !allowedInterest(topic, profile) || profile.guideFeedback?.[topic.slug]) continue;
        const candidates = Object.values(topic.sections).flat().map(getItem).filter((it): it is Item => !!it && allowedItem(it, profile) && !profile.items[it.id]?.dismissed && profile.items[it.id]?.status !== 'done' && profile.items[it.id]?.rating !== -1);
        const type: Kind = goal as Kind;
        const item = candidates.find(it => it.kind === type);
        next.push({ topic, item });
      }
      setResults(next); setStatus('done');
    } catch { setStatus('error'); }
  }
  return <main className="space-y-6">
    <Link className="inline-flex min-h-11 items-center underline" href="/">← Início</Link>
    <ScreenHero topic="astronomia" small />
    <h1 className="display text-5xl md:text-7xl">Guia <span className="text-roxo-claro">com IA</span></h1>
    <p className="max-w-xl text-white/80">Conte o que você gostaria de explorar. O guia busca temas pelo sentido da frase e sugere um ponto de partida do catálogo. Não é um chatbot de respostas livres.</p>
    <form onSubmit={ask} className="grid max-w-xl gap-3">
      <label htmlFor="guide-query">O que despertou sua curiosidade?</label>
      <input id="guide-query" maxLength={240} value={query} onChange={e => setQuery(e.target.value)} placeholder="Ex.: Como os seres vivos viram fósseis?" className="min-h-12 border-2 border-white bg-card px-3" />
      <label>O que quer fazer agora?<select aria-label="O que quer fazer agora?" value={goal} onChange={e=>setGoal(e.target.value)} className="mt-2 block min-h-12 w-full border border-white/50 bg-card px-3"><option value="">Escolha um formato</option><option value="activity">Praticar fora da tela</option><option value="book">Ler um livro</option><option value="video">Assistir a um vídeo</option><option value="game">Jogar</option><option value="podcast">Ouvir um podcast</option></select></label>
      <p className="text-sm text-white/70">A frase é processada no aparelho. O primeiro uso baixa um modelo grande, cerca de 120 MB. Prefira Wi-Fi e evite digitar dados pessoais.</p>
      <button disabled={!query.trim() || !goal || !profile || status === 'loading'} className="brut-roxo min-h-12 px-4 font-bold" type="submit">Buscar com IA</button>
      <Link href="/explorar/" className="inline-flex min-h-11 items-center underline">Explorar sem baixar o modelo →</Link>
    </form>
    {feedback && <p role="status">Sugestão ocultada no guia neste aparelho. A frase não foi guardada. <button className="min-h-11 underline" type="button" onClick={() => { setState(s => ({...s, guideFeedback: {}})); setFeedback(false); }}>Limpar feedback do guia</button></p>}
    <div role="status">{status === 'loading' && 'Preparando o modelo e procurando no catálogo…'}{status === 'error' && 'Não consegui executar o modelo neste aparelho. Tente novamente ou use Explorar.'}{status === 'done' && !results.length && 'Não encontrei uma conexão clara. Tente descrever o assunto de outro jeito.'}</div>
    {(status === 'error' || status === 'done' && !results.length) && <Link href="/explorar/" className="underline">Ir para Explorar</Link>}
    <div className="grid gap-6 md:grid-cols-3">{results.map(({topic, item}) => <section key={topic.slug} className="space-y-4 border border-white/40 p-4">
      <h2 className="display break-words text-2xl">{topic.name}</h2><p className="text-sm">{topic.why}</p><Link href={`/interesse/${topic.slug}/`} className="inline-flex min-h-11 items-center underline">Abrir kit →</Link>
      {item && <div><ItemTile item={item} /></div>}
      <button type="button" className="block min-h-11 text-sm underline" onClick={() => {
        setState(s => ({...s, guideFeedback: {...s.guideFeedback, [topic.slug]: Date.now()}}));
        setResults([]); setStatus('idle'); setFeedback(true);
      }}>Não tem a ver</button>
    </section>)}</div>
  </main>;
}
