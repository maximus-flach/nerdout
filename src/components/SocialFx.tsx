"use client";
import {useEffect,useRef,useState,type CSSProperties,type ReactNode} from 'react';
import {RANKS} from '@/lib/rank';

/** Deterministic PRNG from a string so each @ gets its own constellation. */
function seeded(text:string){let h=2166136261;for(const c of text){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return()=>{h^=h<<13;h^=h>>>17;h^=h<<5;return((h>>>0)%10000)/10000;};}
const reduced=()=>typeof window!=='undefined'&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Avatar: a unique constellation drawn from the username. No uploads, no photos. */
export function Constellation({seed,size=112,accent='#8a02fc',background='#17151e',label}:{seed:string;size?:number;accent?:string;background?:string;label:string}){
 const r=seeded(seed);const n=5+Math.floor(r()*3);
 const pts=Array.from({length:n},(_,i)=>{const a=(i/n)*Math.PI*2+r()*.8;const d=.18+r()*.24;return[50+Math.cos(a)*d*100,50+Math.sin(a)*d*100] as const;});
 const order=[...pts].sort((a,b)=>Math.atan2(a[1]-50,a[0]-50)-Math.atan2(b[1]-50,b[0]-50));
 const path=order.map((p,i)=>(i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)).join(' ');
 const dust=Array.from({length:14},()=>[r()*100,r()*100,r()*.9+.3] as const);
 return <svg role="img" aria-label={label} viewBox="0 0 100 100" width={size} height={size} className="sx-const shrink-0" style={{background,borderColor:accent}as CSSProperties}>
  {dust.map(([x,y,s],i)=><circle key={'d'+i} cx={x} cy={y} r={s*.5} fill="#fff" opacity=".35" className="sx-twinkle" style={{'--i':i}as CSSProperties}/>)}
  <path d={path} fill="none" stroke={accent} strokeWidth="1.6" strokeLinejoin="round" pathLength={1} className="sx-draw"/>
  {order.map(([x,y],i)=><g key={i} className="sx-star" style={{'--i':i,transformOrigin:`${x}px ${y}px`}as CSSProperties}><circle cx={x} cy={y} r={i===0?4:2.6} fill="#fff"/><circle cx={x} cy={y} r={i===0?7:5} fill={accent} opacity=".3"/></g>)}
 </svg>;
}

export function CountUp({value,duration=900}:{value:number;duration?:number}){
 const [shown,setShown]=useState(0);const from=useRef(0);
 useEffect(()=>{if(reduced()){const id=requestAnimationFrame(()=>setShown(value));from.current=value;return()=>cancelAnimationFrame(id);}
  const start=performance.now(),a=from.current;let id=0;
  const tick=(t:number)=>{const k=Math.min(1,(t-start)/duration);const e=1-Math.pow(1-k,3);setShown(Math.round(a+(value-a)*e));if(k<1)id=requestAnimationFrame(tick);else from.current=value;};
  id=requestAnimationFrame(tick);return()=>cancelAnimationFrame(id);},[value,duration]);
 return <span className="tabular-nums">{shown.toLocaleString('pt-BR')}</span>;
}

export const Icon={
 flame:(lit:boolean)=><svg viewBox="0 0 32 32" width="34" height="34" aria-hidden className={lit?'sx-flame':''}><path d="M16 3c2 5 8 8 8 16a8 8 0 0 1-16 0c0-4 2-6 4-8 0 3 1 5 3 5-1-5 0-9 1-13z" fill={lit?'#ffb21d':'#5b5670'}/><path d="M16 17c1 2 3 3 3 6a3 3 0 0 1-6 0c0-2 1-3 2-4 0 1 .5 2 1 2z" fill={lit?'#fff3c4':'#79738f'}/></svg>,
 bolt:<svg viewBox="0 0 32 32" width="34" height="34" aria-hidden className="sx-bolt"><path d="M18 2 6 18h8l-2 12 14-17h-9z" fill="#b66dff" stroke="#fff" strokeWidth="1.5" strokeLinejoin="round"/></svg>,
 compass:<svg viewBox="0 0 32 32" width="34" height="34" aria-hidden><circle cx="16" cy="16" r="13" fill="none" stroke="#fff" strokeWidth="2"/><g className="sx-needle"><path d="M16 6l3 10h-6z" fill="#8a02fc"/><path d="M16 26l-3-10h6z" fill="#f6f0e4"/></g></svg>,
 people:<svg viewBox="0 0 32 32" width="34" height="34" aria-hidden><circle cx="11" cy="11" r="5" fill="#f6f0e4"/><circle cx="22" cy="13" r="4" fill="#b66dff"/><path d="M2 28c0-6 4-9 9-9s9 3 9 9z" fill="#f6f0e4"/><path d="M18 28c0-4 2-7 5-7s7 2 7 7z" fill="#b66dff"/></svg>,
 search:<svg viewBox="0 0 32 32" width="22" height="22" aria-hidden><circle cx="14" cy="14" r="9" fill="none" stroke="currentColor" strokeWidth="3"/><path d="M21 21l8 8" stroke="currentColor" strokeWidth="3" strokeLinecap="round"/></svg>,
};

export function StatTile({icon,value,label,hot=false,i=0,children}:{icon:ReactNode;value:ReactNode;label:string;hot?:boolean;i?:number;children?:ReactNode}){
 return <div className={'sx-tile '+(hot?'sx-tile-hot':'')} style={{'--i':i}as CSSProperties}><div className="flex items-center gap-3">{icon}<div className="min-w-0"><p className="display text-3xl leading-none">{value}</p><p className="label mt-1 opacity-80">{label}</p></div></div>{children}</div>;
}

/** Level meter by days with something done — same thresholds as lib/rank.ts. */
export function RankMeter({days}:{days:number}){
 const idx=RANKS.findLastIndex(r=>days>=r.days);const next=RANKS[idx+1];const base=RANKS[idx].days;
 const pct=next?Math.round((days-base)/(next.days-base)*100):100;const left=next?next.days-days:0;
 return <div className="mt-3 space-y-1"><div className="sx-meter" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="Progresso até o próximo nível"><span style={{'--w':pct+'%'}as CSSProperties}/></div><p className="text-xs opacity-75">{next?`${left} ${left===1?'dia':'dias'} para ${next.name}`:'Nível máximo'}</p></div>;
}

/** Quest progress as a trail of stars: each completion lights one. */
export function QuestTrail({goal,me,them}:{goal:number;me:number;them:number}){
 const total=Math.min(goal,me+them);const done=me+them>=goal;const w=Math.max(goal*44,220);
 const pts=Array.from({length:goal},(_,i)=>[22+i*((w-44)/Math.max(1,goal-1)),i%2?18:42] as const);
 const d=pts.map((p,i)=>(i?'L':'M')+p[0]+' '+p[1]).join(' ');
 const lit=pts.slice(0,total).map((p,i)=>(i?'L':'M')+p[0]+' '+p[1]).join(' ');
 return <div className={'sx-trail '+(done?'sx-done':'')}><svg viewBox={`0 0 ${w} 60`} className="max-h-24 w-full" role="progressbar" aria-valuemin={0} aria-valuemax={goal} aria-valuenow={total} aria-label={`${total} de ${goal} conclusões`}>
  <path d={d} fill="none" stroke="rgb(255 255 255 / .25)" strokeWidth="3" strokeDasharray="2 6" strokeLinecap="round"/>
  {total>1&&<path d={lit} fill="none" stroke="#b66dff" strokeWidth="3.5" pathLength={1} className="sx-draw" strokeLinecap="round"/>}
  {pts.map(([x,y],i)=>{const on=i<total;const mine=i<me;return <g key={i} className={on?'sx-node-on':''} style={{'--i':i,transformOrigin:`${x}px ${y}px`}as CSSProperties}>
   <circle cx={x} cy={y} r={on?11:8} fill={on?(mine?'#8a02fc':'#f6f0e4'):'#211e2d'} stroke="#fff" strokeWidth="2"/>
   {on&&<path d={`M${x} ${y-5}l1.5 3.4 3.7.4-2.8 2.5.8 3.7-3.2-1.9-3.2 1.9.8-3.7-2.8-2.5 3.7-.4z`} fill={mine?'#fff':'#8a02fc'}/>}
  </g>;})}
  {done&&Array.from({length:10},(_,i)=><circle key={'s'+i} cx={pts[goal-1][0]} cy={pts[goal-1][1]} r="2.5" fill={i%2?'#ffb21d':'#b66dff'} className="sx-spark" style={{'--dx':`${Math.cos(i/10*6.28)*34}px`,'--dy':`${Math.sin(i/10*6.28)*28}px`,'--i':i}as CSSProperties}/>)}
 </svg><div className="mt-1 flex flex-wrap gap-4 text-xs"><span className="flex items-center gap-1"><i className="inline-block h-3 w-3 rounded-full border border-white bg-roxo"/>você</span><span className="flex items-center gap-1"><i className="inline-block h-3 w-3 rounded-full border border-white bg-creme"/>dupla</span></div></div>;
}

/** Invite outside the app. Only shares a link; nothing is posted automatically. */
export function ShareInvite({link,compact=false}:{link:string;compact?:boolean}){
 const [msg,setMsg]=useState('');
 const text='Bora explorar coisas novas juntos no NerdOut? Me segue e a gente faz uma missão em dupla: ';
 const full=text+link;
 const copy=async()=>{try{await navigator.clipboard.writeText(link);setMsg('Link copiado!');}catch{setMsg('Copie o link: '+link);}};
 const native=async(fallback:()=>void)=>{if(navigator.share){try{await navigator.share({title:'NerdOut',text,url:link});return;}catch{return;}}fallback();};
 const targets:[string,string,ReactNode,()=>void][]=[
  ['WhatsApp','#25d366',<svg key="g" viewBox="0 0 24 24" width="20" height="20" aria-hidden><path fill="#fff" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.5-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.8 0-1.4.7-2 1-2.3.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.3 0 .5l-.3.5-.4.4c-.1.1-.3.3-.1.6.2.3.7 1.2 1.6 1.9 1.1 1 2 1.3 2.3 1.4.3.1.4.1.6-.1l.8-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.1.1.7-.2 1.3z"/></svg>,()=>window.open('https://wa.me/?text='+encodeURIComponent(full),'_blank','noopener')],
  ['Instagram','linear-gradient(45deg,#f9a825,#e1306c,#8a3ab9)',<svg key="g" viewBox="0 0 24 24" width="20" height="20" aria-hidden fill="none" stroke="#fff" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="#fff"/></svg>,()=>void native(async()=>{await copy();setMsg('Link copiado. Cole no direct ou nos stories do Instagram.');window.open('https://www.instagram.com/direct/inbox/','_blank','noopener');})],
  ['Telegram','#2aabee',<svg key="g" viewBox="0 0 24 24" width="20" height="20" aria-hidden><path fill="#fff" d="M21.5 4.5 2.9 11.6c-1 .4-1 1.2 0 1.5l4.7 1.5 1.8 5.6c.2.6.5.7 1 .3l2.6-2.2 5 3.7c.9.5 1.5.2 1.7-.8l3.1-14.6c.3-1.2-.4-1.8-1.3-1.1zM9.4 14.3l8.9-5.6-7 6.6-.3 3.2z"/></svg>,()=>window.open('https://t.me/share/url?url='+encodeURIComponent(link)+'&text='+encodeURIComponent(text),'_blank','noopener')],
  ['X','#ffffff',<svg key="g" viewBox="0 0 24 24" width="18" height="18" aria-hidden><path fill="#1d1830" d="M17.8 3h3.1l-6.8 7.7 8 10.3h-6.2l-4.9-6.3L5.4 21H2.3l7.3-8.3L2 3h6.4l4.4 5.8zm-1.1 16.2h1.7L7.4 4.7H5.6z"/></svg>,()=>window.open('https://twitter.com/intent/tweet?text='+encodeURIComponent(full),'_blank','noopener')],
  ['E-mail','#f6f0e4',<svg key="g" viewBox="0 0 24 24" width="20" height="20" aria-hidden fill="none" stroke="#1d1830" strokeWidth="2"><rect x="3" y="5" width="18" height="14" rx="1"/><path d="m3 6 9 7 9-7"/></svg>,()=>{window.location.href='mailto:?subject='+encodeURIComponent('Vem pro NerdOut')+'&body='+encodeURIComponent(full);}],
 ];
 return <section className={'sx-invite '+(compact?'':'p-5')} aria-label="Convidar amigos">
  <div className="flex items-center gap-3"><span className="sx-envelope" aria-hidden><svg viewBox="0 0 48 40" width="52" height="44"><rect x="2" y="6" width="44" height="32" fill="#f6f0e4" stroke="#fff" strokeWidth="2"/><path d="M2 6l22 18L46 6" fill="#ebe1cc" stroke="#1d1830" strokeWidth="2"/><circle cx="38" cy="8" r="7" fill="#8a02fc" stroke="#fff" strokeWidth="2"/><path d="M38 4l1.2 2.6 2.8.3-2.1 1.9.6 2.8-2.5-1.5-2.5 1.5.6-2.8-2.1-1.9 2.8-.3z" fill="#fff"/></svg></span><div><h3 className="display text-2xl">Convidar amigos</h3><p className="text-sm opacity-80">Mande seu link. Quem entrar pode te seguir e topar uma missão.</p></div></div>
  <div className="mt-4 grid grid-cols-5 gap-1">{targets.map(([name,color,glyph,go],i)=><button key={name} type="button" onClick={go} className="sx-share" style={{'--c':color,'--i':i}as CSSProperties} aria-label={'Convidar pelo '+name}><span className="sx-share-dot">{glyph}</span><span className="text-[11px]">{name}</span></button>)}</div>
  <div className="mt-3 flex gap-2"><input readOnly value={link} aria-label="Seu link de convite" onFocus={e=>e.currentTarget.select()} className="min-h-11 min-w-0 flex-1 border border-white/40 bg-bg px-3 text-sm"/><button type="button" onClick={()=>void copy()} className="brut-roxo min-h-11 px-4 text-sm font-semibold">Copiar</button></div>
  {msg&&<p role="status" className="mt-2 text-sm">{msg}</p>}
 </section>;
}
