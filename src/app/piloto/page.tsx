"use client";
import { ScreenHero } from "@/components/ScreenHero";
import Link from 'next/link';
import {useEffect,useState} from 'react';
import {setState,useAppState} from '@/lib/store';
import {findAny} from '@/lib/reco';

const WEEK = 7 * 86400000;
export default function Pilot() {
  const s = useAppState();
  const [now, setNow] = useState(0);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const initial = window.setTimeout(tick, 0);
    const timer = window.setInterval(tick, 30_000);
    return () => { clearTimeout(initial); clearInterval(timer); };
  }, []);
  if (!s) return <p>Carregando…</p>;
  const start = s.pilotStartedAt;
  const end = start ? start + WEEK : 0;
  const events = start ? s.log.filter(e => e.at >= start && e.at < end) : [];
  const unique = (status: 'started'|'done', offline = false) => new Set(events.filter(e => e.status === status && (!offline || findAny(s,e.id)?.kind === 'activity')).map(e => e.id)).size;
  const report = { versao: 1, janelaCompleta: !!start && now >= end, iniciouOuConcluiu: events.some(e=>e.status==='started'||e.status==='done'), iniciados: unique('started'), concluidos: unique('done'), atividadesForaDaTelaConcluidas: unique('done',true) };
  const button = 'brut-roxo inline-flex min-h-12 items-center px-4 font-bold';
  return <main className="max-w-2xl space-y-6">
    <Link href="/" className="inline-flex min-h-11 items-center underline">← Início</Link>
    <ScreenHero topic="corrida" small />
    <h1 className="display text-5xl">Piloto de <span className="text-roxo-claro">7 dias</span></h1>
    <p>Experimente pelo menos uma coisa. Use os botões Comecei, Terminei ou Fiz! nos cards. Ao final, veja o que você começou ou fez — não medimos tempo de tela.</p>
    <p>Participação voluntária, para adultos nesta etapa. Nada é enviado automaticamente. O relatório exportado só tem contagens, sem nomes, títulos, buscas ou identificador. Compartilhe-o apenas se quiser.</p>
    {!s.onboardedAt ? <Link href="/" className={button}>Configurar meu perfil</Link> : s.ageBand !== '18+' ? <p>O piloto experimental está disponível apenas para perfis adultos.</p> : !start ? <button className={button} onClick={() => setState(st=>({...st,pilotStartedAt:Date.now()}))}>Iniciar piloto</button> : <section aria-label="Resultado do piloto" className="brut space-y-4 p-5">
      <p>{report.janelaCompleta ? 'Janela concluída.' : `Em andamento até ${new Date(end).toLocaleDateString('pt-BR')}.`}</p>
      <p>Começados: <b>{report.iniciados}</b> · Concluídos: <b>{report.concluidos}</b> · Atividades fora da tela: <b>{report.atividadesForaDaTelaConcluidas}</b></p>
      <a className={button} download="nerdout-piloto.json" href={'data:application/json;charset=utf-8,'+encodeURIComponent(JSON.stringify(report,null,2))}>Baixar resumo</a>
      <button className="ml-3 min-h-11 underline" onClick={() => setState(st=>({...st,pilotStartedAt:undefined}))}>Encerrar e apagar piloto</button>
    </section>}
    <Link href="/fazer/" className="inline-flex min-h-11 items-center underline">Escolher uma atividade →</Link>
  </main>;
}
