"use client";
import {ScreenHero} from './ScreenHero';
import { useClock } from "@/lib/use-clock";
import Link from 'next/link';
import Image from 'next/image';
import {useCallback,useEffect,useState,type CSSProperties,type FormEvent,type ReactNode} from 'react';
import {useAccount} from '@/lib/account';
import {useAppState} from '@/lib/store';
import {scoreOf} from '@/lib/rank';
import {usePractice} from '@/lib/practice-store';
import {getInterest,getItem} from '@/lib/catalog';
import {interestMedia, missionMedia} from '@/lib/editorial-media';
import {Avatar,PRESETS,prepareAvatar,uploadAvatar} from './Avatars';
import {Room} from './Room';
import {Constellation,CountUp,Icon,StatTile,RankMeter,QuestTrail,ShareInvite} from './SocialFx';
import {SimilarPeople,ThemeChoice} from './Community';
import {ConnectionsUniverse} from './ConnectionsUniverse';
import {social,community,getProfile,saveProfile,searchProfiles,profileLink,readableForeground,FORMATS,DEFAULT_THEME,STATUS_LABEL,type SocialProfile,type Theme,type SocialStatus,type Score,type Followers,type Relationship,type Quest,type Friend,type ReviewQueue} from '@/lib/social';

const input='mt-1 min-h-12 w-full border border-white/50 bg-bg px-3 py-2 text-white';
const button='inline-flex min-h-11 items-center justify-center border border-white/50 px-4 py-2 text-sm font-semibold disabled:opacity-40';
const primary=button+' bg-roxo text-white';
function errorText(e:unknown){return e instanceof Error?e.message:'Não foi possível concluir.';}
const coverStyle:Record<string,string>={stars:'radial-gradient(circle at 20% 30%,#ffffff55 1px,transparent 2px),linear-gradient(135deg,#1a1530,#50307a)',paper:'linear-gradient(120deg,#ece5d6,#cbbda6)',grid:'repeating-linear-gradient(0deg,transparent,transparent 22px,#ffffff20 23px),repeating-linear-gradient(90deg,#302540,#302540 22px,#ffffff20 23px)',waves:'repeating-radial-gradient(ellipse at 10% 100%,#31203e,#31203e 24px,#70448a 25px,#70448a 28px)'};


function Library({profile}:{profile:SocialProfile}){
 const [format,setFormat]=useState('all');const [status,setStatus]=useState('all');
 const rows=profile.library.filter(i=>(format==='all'||i.kind===format)&&(status==='all'||i.status===status));
 return <section className="space-y-4" aria-label="Biblioteca compartilhada"><h2 className="display text-3xl">Biblioteca</h2><div className="flex flex-wrap gap-3"><label>Formato<select className={input} value={format} onChange={e=>setFormat(e.target.value)}><option value="all">Todos</option>{FORMATS.map(([k,label])=><option key={k} value={k}>{label}</option>)}</select></label><label>Estado<select className={input} value={status} onChange={e=>setStatus(e.target.value)}><option value="all">Todos</option>{Object.entries(STATUS_LABEL).map(([k,label])=><option key={k} value={k}>{label}</option>)}</select></label></div>{rows.length?<div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">{rows.map(i=>{const item=getItem(i.id);return <Link key={i.id} href={`/conteudo/${encodeURIComponent(i.id)}/`} className="min-w-0 space-y-2 border border-white/30 p-3">{item?.image?<Image unoptimized width={400} height={600} alt={i.title} src={item.image} className="aspect-[2/3] w-full object-cover" loading="lazy"/>:<div className="flex aspect-[2/3] items-center justify-center bg-card2 p-4">{i.title}</div>}<h3 className="break-words font-semibold">{i.title}</h3><p className="text-sm text-white/75">{STATUS_LABEL[i.status]}</p></Link>;})}</div>:<p>Nenhum conteúdo compartilhado com esses filtros.</p>}</section>;
}

function Report({kind,target}:{kind:string;target:string}){
 const [open,setOpen]=useState(false);const [reason,setReason]=useState('other');const [detail,setDetail]=useState('');const [msg,setMsg]=useState('');const [busy,setBusy]=useState(false);const acc=useAccount();
 if(!acc.session)return null;
 return <div><button className="min-h-11 text-sm underline" onClick={()=>setOpen(v=>!v)}>Denunciar</button>{open&&<form className="space-y-2" onSubmit={async e=>{e.preventDefault();setBusy(true);try{await social('report',{kind,username:target,reason,detail});setMsg('Denúncia recebida para revisão.');}catch(e){setMsg(errorText(e));}finally{setBusy(false);}}}><label>Motivo<select className={input} value={reason} onChange={e=>setReason(e.target.value)}>{[['spam','Spam'],['harassment','Assédio'],['sexual','Conteúdo sexual'],['danger','Risco ou violência'],['privacy','Privacidade'],['other','Outro']].map(([k,n])=><option key={k} value={k}>{n}</option>)}</select></label><label>Detalhes<textarea className={input} maxLength={500} value={detail} onChange={e=>setDetail(e.target.value)}/></label><button className={button} disabled={busy||!!msg}>Enviar denúncia</button>{msg&&<p role="status">{msg}</p>}</form>}</div>;
}

export function ProfileHero({name,username,bio,interests,theme,avatarPath,preview,visibility,onEdit,children}:{name:string;username:string;bio:string;interests:string[];theme:Theme;avatarPath?:string|null;preview?:string|null;visibility:'private'|'public';onEdit?:()=>void;children?:ReactNode}){
 const fg=readableForeground(theme.background,theme.foreground);
 return <section style={{background:theme.background,color:fg,transition:'background .35s, color .35s'}as CSSProperties} className="sx-card overflow-hidden">
  <div className="sx-cover relative h-40 md:h-56" style={{background:coverStyle[theme.cover]??coverStyle.stars,backgroundSize:theme.cover==='stars'?'28px 28px,100% 100%':undefined,transition:'background .35s'}}><span className="sx-comet" aria-hidden/>{onEdit&&<button onClick={onEdit} className="brut absolute right-3 top-3 z-[2] flex min-h-11 items-center gap-2 bg-bg px-3 text-sm font-semibold text-white" aria-label="Editar perfil">✎ Editar</button>}</div>
  <div className="space-y-4 p-5 md:p-8">
   <div className="flex flex-wrap items-end gap-4"><div key={(theme.avatar??'')+(preview??avatarPath??'')} className="sx-swap relative z-[2] -mt-20 md:-mt-24"><Avatar username={username} theme={theme} avatarPath={avatarPath} preview={preview} size={128}/></div><div className="min-w-0 flex-1"><h1 className="display break-words text-4xl md:text-5xl">{name||'Seu nome'}</h1><p className="break-all opacity-80">@{username||'seu_arroba'} · {visibility==='public'?'Público':'Privado'}</p></div></div>
   {bio&&<p className="whitespace-pre-wrap break-words">{bio}</p>}
   {interests.length>0&&<div className="flex flex-wrap gap-2">{interests.map((i,k)=><span key={i} className="sx-person border-2 border-current/40 px-3 py-1 text-sm" style={{'--i':k}as CSSProperties}>{i}</span>)}</div>}
   {children}
  </div>
 </section>;
}

export function ProfileView({profile,onRefresh,onEdit}:{profile:SocialProfile;onRefresh?:()=>void;onEdit?:()=>void}){
 const acc=useAccount();const local=useAppState();const practice=usePractice();const [remote,setScore]=useState<Score|null>(null);
 const now = useClock();
 const score:Score|null=profile.owner&&local?{...scoreOf(local.log,local.items,now,local.personalization?.timezone,practice.sessions),rules:''}:remote;const [followers,setFollowers]=useState<Followers|null>(null);const [rel,setRel]=useState<Relationship|null>(null);const [err,setErr]=useState('');const [busy,setBusy]=useState(false);
 const load=useCallback(async()=>{try{const [s,f]=await Promise.all([social<Score|null>('score',{username:profile.username}),social<Followers|null>('followers',{username:profile.username})]);setScore(s);setFollowers(f);if(acc.session&&!profile.owner)setRel(await social<Relationship>('relationship',{username:profile.username}));}catch(e){setErr(errorText(e));}},[profile.username,profile.owner,acc.session]);useEffect(()=>{void Promise.resolve().then(load);},[load]);
 const action=async(op:string)=>{setBusy(true);setErr('');try{await social(op,{username:profile.username});await load();onRefresh?.();}catch(e){setErr(errorText(e));}finally{setBusy(false);}};
 const theme={...DEFAULT_THEME,...profile.theme};
 const followLabel=rel?.outgoing==='pending'?'Cancelar solicitação':rel?.outgoing==='accepted'?'Deixar de seguir':'Seguir';
 return <div className="space-y-8">
  <ProfileHero name={profile.display_name} username={profile.username} bio={profile.bio} interests={profile.interests} theme={theme} avatarPath={profile.avatar_path} visibility={profile.visibility} onEdit={profile.owner?onEdit:undefined}>
    <p className="flex flex-wrap gap-5 font-semibold"><span><CountUp value={followers?.following??0}/> seguindo</span><span><CountUp value={followers?.followers??0}/> seguidores</span></p>
    {!profile.owner&&<div className="flex flex-wrap gap-3">{acc.session?<><button className={rel?.outgoing?button:'brut-roxo min-h-11 px-5 font-semibold'} disabled={busy||rel?.blocked} onClick={()=>void action(rel?.outgoing?'unfollow':'follow')}>{followLabel}</button>{rel?.mutual&&<QuestInvite username={profile.username}/>}<button className={button} disabled={busy} onClick={()=>void action(rel?.blocked?'unblock':'block')}>{rel?.blocked?'Desbloquear':'Bloquear'}</button></>:<Link href="/entrar/" className={primary}>Entrar para seguir</Link>}<Report kind="profile" target={profile.username}/></div>}
    {err&&<p role="alert">{err}</p>}
  </ProfileHero>
  {score&&(profile.owner||profile.show_progress)&&<section aria-label="Estatísticas" className="space-y-3"><h2 className="display text-3xl">Estatísticas</h2><div className="grid grid-cols-2 gap-3">
   <StatTile i={0} hot={score.lit} icon={Icon.flame(score.lit)} value={<CountUp value={score.streak}/>} label={score.lit?"dias de ofensiva":"ofensiva · faça algo hoje"}/>
   <StatTile i={1} icon={Icon.bolt} value={<CountUp value={score.xp}/>} label="XP · 20 por conclusão"/>
   <StatTile i={2} icon={Icon.compass} value={score.rank} label="nível"><RankMeter days={score.days}/></StatTile>
   <StatTile i={3} icon={Icon.people} value={<CountUp value={score.days}/>} label="dias com algo feito"/>
  </div></section>}
  {profile.owner&&followers?.requests.length?<section className="sx-card space-y-3 p-4"><h2 className="display text-2xl">Querem te seguir</h2>{followers.requests.map(r=><div key={r.username} className="flex flex-wrap items-center gap-3"><Constellation seed={r.username} size={44} label=""/><span className="flex-1">@{r.username}</span><button className={primary} onClick={async()=>{try{await social('accept_follow',{username:r.username});await load();}catch(e){setErr(errorText(e));}}}>Aceitar</button><button className={button} onClick={async()=>{try{await social('block',{username:r.username});await load();}catch(e){setErr(errorText(e));}}}>Bloquear</button></div>)}</section>:null}
  {profile.owner&&<ConnectionsUniverse me={profile}/>}
  {profile.owner?<Room/>:<Room handle={profile.username} title={`Quarto de ${profile.display_name}`}/>}
  {profile.owner&&<Link href="/wrapped/" className="wr-card flex min-h-16 items-center justify-between gap-3 p-4 font-semibold"><span><span className="label block text-[10px] text-roxo-claro">NerdOut Wrapped</span><span className="display text-[26px] leading-none">Sua retrospectiva</span></span><span aria-hidden className="text-2xl">→</span></Link>}
  <Library profile={profile}/>
 </div>;
}

function Editor({existing,reload}:{existing:SocialProfile|null;reload:()=>Promise<void>}){
 const state=useAppState();const acc=useAccount();const [username,setUsername]=useState(existing?.username??'');const [name,setName]=useState(existing?.display_name??'');const [bio,setBio]=useState(existing?.bio??'');const [interests,setInterests]=useState(existing?.interests??[]);const [custom,setCustom]=useState('');const [visibility,setVisibility]=useState<'private'|'public'>(existing?.visibility??'private');const [searchable,setSearchable]=useState(existing?.searchable??false);const [progress,setProgress]=useState(existing?.show_progress??false);const [formats,setFormats]=useState(existing?.share_formats??[]);const [hidden,setHidden]=useState(existing?.hidden_items??[]);const [theme,setTheme]=useState(existing?.theme??DEFAULT_THEME);const [busy,setBusy]=useState(false);const [file,setFile]=useState<{blob:Blob;url:string}|null>(null);const [err,setErr]=useState('');const [msg,setMsg]=useState('');
 const suggested=Object.keys(state?.interests??{}).map(getInterest).filter(Boolean).map(i=>i!.name);
 const local=acc.sync!=='conflict'&&typeof window!=='undefined'&&localStorage.getItem('nerdout:owner')===acc.session?.user.id;
 const items=local?Object.keys(state?.items??{}).map(getItem).filter(Boolean):[];
 const toggle=(a:string[],v:string)=>a.includes(v)?a.filter(x=>x!==v):[...a,v];
 async function submit(e:FormEvent){e.preventDefault();setBusy(true);setErr('');try{const t=theme.avatar==='upload'&&!file&&!existing?.avatar_path?{...theme,avatar:'constellation'}:theme;await saveProfile({username,display_name:name,bio,interests,visibility,searchable,show_progress:progress,theme:t,share_formats:formats,hidden_items:hidden});if(file&&theme.avatar==='upload'&&acc.session){await uploadAvatar(file.blob,acc.session.user.id,existing?.avatar_path);setFile(null);}setMsg('Perfil salvo.');await reload();}catch(e){setErr(errorText(e));}finally{setBusy(false);}}
 const previewTheme={...DEFAULT_THEME,...theme};
 return <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)] lg:items-start"><div className="order-2 min-w-0 space-y-6 lg:order-1"><form className="space-y-6" onSubmit={submit}><fieldset className="space-y-3"><legend className="display text-2xl">Avatar</legend><div className="flex flex-wrap gap-2">{[['constellation','Constelação'],...PRESETS].map(([id,label])=><button key={id} type="button" className="av-pick" aria-pressed={theme.avatar===id||(!theme.avatar&&id==='constellation')} aria-label={label} title={label} onClick={()=>setTheme({...theme,avatar:id})}><Avatar username={username||'nerdout'} theme={{...theme,avatar:id}} size={60} label={label}/></button>)}{existing?.can_upload!==false&&<label className="av-pick grid h-[72px] w-[72px] cursor-pointer place-items-center text-center text-xs font-semibold" aria-pressed={theme.avatar==='upload'} title="Enviar foto"><input type="file" className="sr-only" accept="image/jpeg,image/png,image/webp,image/gif" disabled={!existing} onChange={async e=>{const f=e.target.files?.[0];e.target.value='';if(!f)return;setErr('');try{const r=await prepareAvatar(f);if(file)URL.revokeObjectURL(file.url);setFile(r);setTheme({...theme,avatar:'upload'});}catch(x){setErr(errorText(x));}}}/>{theme.avatar==='upload'&&(file||existing?.avatar_path)?<Avatar username={username} theme={theme} avatarPath={existing?.avatar_path} preview={file?.url} size={60} label="Sua foto"/>:<span className="grid h-[60px] w-[60px] place-items-center rounded-full border-2 border-dashed border-white/60">＋<br/>Foto</span>}</label>}</div><p className="text-sm text-white/75">{existing?.can_upload===false?'Contas de 11–12 anos usam os avatares animados.':!existing?'Salve o perfil uma vez para poder enviar foto.':'A foto é cortada em quadrado e regravada sem localização ou outros metadados. Ela aparece no perfil logo após salvar e pode ser denunciada.'}</p></fieldset><div className="grid gap-4 md:grid-cols-2"><label>Nome de exibição<input className={input} value={name} onChange={e=>setName(e.target.value)} maxLength={40} required/></label><label>Identificador @<input className={input} value={username} onChange={e=>setUsername(e.target.value.toLowerCase())} minLength={3} maxLength={24} pattern="[a-z][a-z0-9_]{2,23}" required/></label></div><p className="text-sm text-white/75">O @ pode ser trocado a cada 7 dias; o servidor impõe o prazo. {existing?.username_change_available_at&&'Próxima troca: '+new Date(existing.username_change_available_at).toLocaleString('pt-BR')}</p><label className="block">Bio <span className="text-sm text-white/60">({bio.length}/180)</span><textarea className={input} value={bio} placeholder="Ex.: Lendo ficção científica e aprendendo a desenhar." onChange={e=>setBio(e.target.value)} maxLength={180}/></label><fieldset className="space-y-3"><legend className="display text-2xl">Interesses escolhidos para mostrar</legend><div className="flex flex-wrap gap-2">{Array.from(new Set([...suggested,...interests])).map(i=><button key={i} type="button" aria-pressed={interests.includes(i)} className={interests.includes(i)?primary:button} onClick={()=>setInterests(toggle(interests,i).slice(0,12))}>{i}</button>)}</div><div className="flex gap-2"><label className="flex-1">Outro interesse<input className={input} maxLength={45} value={custom} onChange={e=>setCustom(e.target.value)}/></label><button type="button" className={button+' self-end'} onClick={()=>{if(custom.trim())setInterests(Array.from(new Set([...interests,custom.trim()])).slice(0,12));setCustom('');}}>Adicionar</button></div></fieldset><fieldset className="space-y-3"><legend className="display text-2xl">Privacidade</legend><label className="block">Visibilidade<select className={input} value={visibility} onChange={e=>setVisibility(e.target.value as 'private'|'public')}><option value="private">Privado — você e seguidores aceitos</option><option value="public">Público — visitantes podem abrir o link</option></select></label><label className="flex min-h-11 items-center gap-3"><input type="checkbox" checked={searchable} onChange={e=>setSearchable(e.target.checked)}/>Permitir aparecer na busca quando público</label><label className="flex min-h-11 items-center gap-3"><input type="checkbox" checked={theme.room==='public'} onChange={e=>setTheme({...theme,room:e.target.checked?'public':'private'})}/>Deixar quem vê meu perfil visitar meu quarto (Meu Universo)</label><label className="flex min-h-11 items-center gap-3"><input type="checkbox" checked={progress} onChange={e=>setProgress(e.target.checked)}/>Mostrar ofensiva e nível para quem vê o perfil</label><p className="text-sm text-white/75">Começa privado. Não há aprovação prévia: quem abusar pode ser denunciado e suspenso. Uma página pública pode ser vista sem login; bloquear alguém não apaga cópias e capturas já feitas.</p></fieldset><fieldset className="space-y-3"><legend className="display text-2xl">Biblioteca compartilhada</legend><p>Escolha os formatos. Todos os itens desses formatos entram, exceto os que você ocultar abaixo.</p><div className="flex flex-wrap gap-2">{FORMATS.map(([id,label])=><button key={id} type="button" className={formats.includes(id)?primary:button} aria-pressed={formats.includes(id)} onClick={()=>setFormats(toggle(formats,id))}>{label}</button>)}</div><details><summary className="min-h-11 cursor-pointer underline">Ocultar itens específicos</summary>{!local&&<p>Resolva a sincronização em <Link href="/entrar/" className="underline">Sua conta</Link> para escolher itens deste aparelho. Nenhuma biblioteca de outra conta é importada.</p>}{items.map(i=><label key={i!.id} className="flex min-h-11 items-center gap-3"><input type="checkbox" checked={hidden.includes(i!.id)} onChange={()=>setHidden(toggle(hidden,i!.id))}/>Ocultar: {i!.title}</label>)}</details><p className="text-sm text-white/70">São exibidos itens do catálogo da biblioteca sincronizada. Salvos, em andamento e concluídos ficam em filtros. Itens ocultos e formatos desabilitados não são publicados.</p></fieldset><fieldset className="space-y-4"><legend className="display text-2xl">Personalização</legend><div className="grid grid-cols-2 gap-4 md:grid-cols-4">{(['background','foreground','accent']as const).map(k=><label key={k}>{({background:'Fundo',foreground:'Texto',accent:'Destaque'})[k]}<input type="color" className="block h-12 w-full" value={theme[k]} onChange={e=>setTheme({...theme,[k]:e.target.value})}/></label>)}<label>Capa pronta<select className={input} value={theme.cover} onChange={e=>setTheme({...theme,cover:e.target.value})}>{[['stars','Estrelas'],['paper','Papel'],['grid','Grade'],['waves','Ondas']].map(([v,n])=><option key={v} value={v}>{n}</option>)}</select></label></div><p className="text-sm text-white/75">Cores livres com ajuste automático de contraste do texto. Não aceitamos código, HTML ou scripts em perfis.</p></fieldset><button className={primary} disabled={busy}>{busy?'Salvando…':'Salvar perfil'}</button></form>{msg&&<p role="status">{msg}</p>}{err&&<p role="alert">{err}</p>}</div><aside className="order-1 min-w-0 space-y-2 lg:order-2 lg:sticky lg:top-24" aria-label="Prévia ao vivo"><p className="label flex items-center gap-2"><span className="live-dot" aria-hidden/>Prévia ao vivo</p><ProfileHero name={name} username={username} bio={bio} interests={interests} theme={previewTheme} avatarPath={existing?.avatar_path} preview={file?.url} visibility={visibility}/></aside></div>;
}

function Search({compact=false}:{compact?:boolean}){
 const [term,setTerm]=useState('');const [rows,setRows]=useState<SocialProfile[]>([]);const [err,setErr]=useState('');const [searched,setSearched]=useState(false);const [busy,setBusy]=useState(false);
 return <section className="space-y-6"><h2 className={compact?"display text-3xl":"display text-4xl"}>{compact?"Pessoas":"Encontrar pessoas"}</h2>
  <form className="sx-card flex items-center gap-2 p-2" onSubmit={async e=>{e.preventDefault();setErr('');setBusy(true);try{setRows(await searchProfiles(term));setSearched(true);}catch(e){setErr(errorText(e));}finally{setBusy(false);}}}><span className="pl-2 text-roxo-claro">{Icon.search}</span><label className="sr-only" htmlFor="busca-pessoas">Nome ou @</label><input id="busca-pessoas" className="min-h-12 min-w-0 flex-1 bg-transparent px-2 text-lg outline-none" placeholder="Nome ou @" value={term} onChange={e=>setTerm(e.target.value)} minLength={2} maxLength={50} required/><button className="brut-roxo min-h-12 px-5 font-semibold" disabled={busy}>{busy?'…':'Buscar'}</button></form>
  {rows.length>0&&<ul className={compact?"space-y-3":"grid grid-cols-2 gap-3 md:grid-cols-3"}>{rows.map((r,i)=><li key={r.username}><Link href={`/u/?nome=${encodeURIComponent(r.username)}`} className={compact?"sx-person sx-compact brut bg-card p-3":"sx-person brut flex h-full flex-col items-center gap-2 bg-card p-4 text-center"} style={{'--i':i}as CSSProperties}><Avatar username={r.username} theme={r.theme} avatarPath={r.avatar_path} size={compact?48:72} label=""/><b className="break-words">{r.display_name}</b><span className="break-all text-sm opacity-75">@{r.username}</span>{r.interests.length>0&&<span className="text-xs opacity-70">{r.interests.slice(0,3).join(' · ')}</span>}<span className="mt-auto pt-2 text-sm font-semibold text-roxo-claro">Ver perfil →</span></Link></li>)}</ul>}
  {!rows.length&&<div className="flex flex-wrap items-center gap-6 py-2">{!compact&&<div className="sx-orbit" aria-hidden><span/><span/></div>}<p className="max-w-sm">{searched?'Ninguém com esse nome por aqui ainda. Que tal chamar seus amigos?':'Busque pelo nome ou @. Só aparecem perfis públicos que aceitaram aparecer na busca.'}</p></div>}
  {err&&<p role="alert">{err}</p>}
 </section>;
}

function Moderation(){
 const [queue,setQueue]=useState<ReviewQueue|null>(null);const [err,setErr]=useState('');const [busy,setBusy]=useState(false);const [ban,setBan]=useState('');const [reason,setReason]=useState('');
 const load=useCallback(async()=>{try{setQueue(await social<ReviewQueue>('admin_queue'));}catch(e){setErr(errorText(e));}},[]);useEffect(()=>{void Promise.resolve().then(load);},[load]);
 async function decide(id:number,approve:boolean){setBusy(true);try{await social('admin_decide',{kind:'report',id,approve});await load();}catch(e){setErr(errorText(e));}finally{setBusy(false);}}
 return <section className="space-y-6"><h2 className="display text-4xl">Moderação</h2><p>Contas não passam por aprovação prévia. Aqui você trata denúncias de perfil e suspende quem abusar; a suspensão torna o perfil privado e cancela missões em andamento.</p>{err&&<p role="alert">{err}</p>}{queue&&<section className="space-y-4"><h3 className="display text-2xl">Denúncias</h3>{queue.reports.map(r=><article key={r.id} className="space-y-3 border border-white/30 p-4"><p>@{r.target} · {r.reason}</p><p>{r.detail}</p><button disabled={busy} className={button} onClick={()=>void decide(r.id,true)}>Marcar tratada</button><button disabled={busy} className={button} onClick={()=>void decide(r.id,false)}>Descartar denúncia</button></article>)}{!queue.reports.length&&<p>Nenhuma denúncia aberta.</p>}</section>}<form className="space-y-3" onSubmit={async e=>{e.preventDefault();if(!confirm('Suspender acesso social e tornar o perfil privado?'))return;try{await social('admin_suspend_member',{username:ban,reason});setBan('');setReason('');await load();}catch(e){setErr(errorText(e));}}}><label>Suspender @<input className={input} value={ban} onChange={e=>setBan(e.target.value)} required/></label><label>Motivo interno<input className={input} maxLength={300} value={reason} onChange={e=>setReason(e.target.value)}/></label><button className={button}>Suspender perfil social</button><button type="button" className={button} onClick={async()=>{try{await social('admin_unsuspend_member',{username:ban});setErr('Suspensão removida.');}catch(e){setErr(errorText(e));}}}>Remover suspensão</button></form></section>;
}

function QuestInvite({username}:{username:string}){
 const [open,setOpen]=useState(false);const [goal,setGoal]=useState(3);const [days,setDays]=useState(7);const [topic,setTopic]=useState('');const [msg,setMsg]=useState('');const [busy,setBusy]=useState(false);
 return <div className="space-y-2"><button className="brut-roxo min-h-11 px-4 text-sm font-semibold" aria-expanded={open} onClick={()=>setOpen(v=>!v)}>Convidar para missão</button>{open&&<form className="flex flex-wrap items-end gap-3" onSubmit={async e=>{e.preventDefault();setBusy(true);try{if(topic)await community('quest_invite_theme',{username,goal,days,theme:topic});else await social('quest_invite',{username,goal,days});setMsg('Convite enviado. A missão começa quando a outra pessoa aceitar.');}catch(e){setMsg(errorText(e));}finally{setBusy(false);}}}><ThemeChoice username={username} value={topic} onChange={setTopic}/><label>Meta juntos<select className={input} value={goal} onChange={e=>setGoal(Number(e.target.value))}>{[2,3,5,8,10].map(n=><option key={n} value={n}>{n} {topic?'conclusões ou práticas':'conclusões'}</option>)}</select></label><label>Prazo<select className={input} value={days} onChange={e=>setDays(Number(e.target.value))}>{[3,7,14].map(n=><option key={n} value={n}>{n} dias</option>)}</select></label><button className={button} disabled={busy||!!msg}>Enviar convite</button>{msg&&<p role="status" className="w-full">{msg}</p>}</form>}</div>;
}

function MissionArt({theme}:{theme?:string}){
 const thematicImage=theme ? interestMedia(theme) : undefined;
 const image=thematicImage ?? missionMedia;
 return <>{image&&<Image alt="" src={image} width={640} height={360} className="mission-photo"/>}<span className="label">{(thematicImage && theme && getInterest(theme)?.name) || "Exploração em dupla"}</span></>;
}

function Quests({me, theme}:{me:string;theme?:string}){
 const [rows,setRows]=useState<Quest[]>([]);const [friends,setFriends]=useState<Friend[]>([]);const [err,setErr]=useState('');const [busy,setBusy]=useState(false);const [loaded,setLoaded]=useState(false);
 const load=useCallback(async()=>{try{const [q,f]=await Promise.all([social<Quest[]>('quests'),social<Friend[]>('friends')]);setRows(q);setFriends(f);}catch(e){setErr(errorText(e));}finally{setLoaded(true);}},[]);useEffect(()=>{void Promise.resolve().then(load);},[load]);
 const act=async(op:string,id:number)=>{setBusy(true);setErr('');try{await social(op,{id});await load();}catch(e){setErr(errorText(e));}finally{setBusy(false);}};
 const busyWith=new Set(rows.filter(q=>q.status!=='finished').map(q=>q.partner));
 const free=friends.filter(f=>!busyWith.has(f.username));
 return <section className="space-y-6"><div><h2 className="display text-4xl">Missões em dupla</h2><p className="mt-2 max-w-2xl opacity-85">Escolham uma meta e um prazo. Cada conteúdo que vocês concluírem acende uma estrela na trilha dos dois.</p></div>
  {err&&<p role="alert">{err}</p>}
  <div className="grid gap-5 md:grid-cols-2">{rows.map((q,i)=>{const total=q.me+q.them;const done=total>=q.goal;const invited=q.status==='invited';return <article key={q.id} className={'mission-card min-w-0 '+(invited&&!q.mine?'sx-invited':'')} style={{'--i':i}as CSSProperties}>
   <div className="mission-plate"><MissionArt theme={q.theme??theme}/></div>
   <div className="mission-body space-y-3"><div className="flex flex-wrap items-center gap-y-2"><div className="sx-duo"><Constellation seed={me} size={52} label="Você"/><Constellation seed={q.partner} size={52} accent="#f6f0e4" label={'@'+q.partner}/></div>{!invited&&<span className="sx-link-rope" aria-hidden/>}<span className="label ml-auto shrink-0">{q.theme?'◆ ':''}{q.goal} em {q.days} dias</span></div>
   <h3 className="text-lg font-semibold">Você + <Link className="underline" href={`/u/?nome=${encodeURIComponent(q.partner)}`}>@{q.partner}</Link></h3>
   {invited?<><p>{q.mine?'Convite enviado. A trilha começa quando a dupla aceitar.':`@${q.partner} chamou você para uma missão!`}</p><div className="flex flex-wrap gap-3">{!q.mine&&<><button className="brut-roxo min-h-11 px-5 font-semibold" disabled={busy} onClick={()=>void act('quest_accept',q.id)}>Aceitar</button><button className={button} disabled={busy} onClick={()=>void act('quest_decline',q.id)}>Recusar</button></>}{q.mine&&<button className={button} disabled={busy} onClick={()=>void act('quest_cancel',q.id)}>Cancelar convite</button>}</div></>:<>
    <QuestTrail goal={q.goal} me={q.me} them={q.them}/>
    <p className="font-semibold">{Math.min(total,q.goal)}/{q.goal} · você {q.me} · @{q.partner} {q.them}</p>
    <p className="text-sm opacity-80" role="status">{done?'Missão cumprida! Vocês acenderam a trilha inteira.':q.status==='finished'?'Prazo encerrado.':'Termina em '+new Date(q.ends_at).toLocaleDateString('pt-BR',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}</p>
    {q.theme&&<p className="text-sm opacity-80" data-testid="quest-theme">Vale concluir ou praticar {getInterest(q.theme)?.name.replace(/\s*\([^)]*\)$/,'')??q.theme}.</p>}
    {q.status==='active'&&!done&&<div className="flex flex-wrap gap-3">{q.theme&&<Link href={`/praticar/`} className={button}>Praticar</Link>}<Link href="/fazer/" className="brut-roxo inline-flex min-h-11 items-center px-5 font-semibold">Fazer algo agora</Link><button className={button} disabled={busy} onClick={()=>void act('quest_cancel',q.id)}>Desistir</button></div>}
   </>}</div>
  </article>;})}</div>
  {loaded&&!rows.length&&<div className="flex flex-wrap items-center gap-6"><div className="sx-orbit" aria-hidden><span/><span/></div><p className="max-w-sm">Nenhuma missão ainda. Chame alguém que você segue e que te segue de volta.</p></div>}
  <section className="space-y-3"><h3 className="display text-2xl">Chamar para missão</h3>{free.length?<ul className="grid gap-3 md:grid-cols-2">{free.map((f,i)=><li key={f.username} className="sx-person sx-card flex flex-wrap items-center gap-3 p-3" style={{'--i':i}as CSSProperties}><Constellation seed={f.username} size={52} label=""/><span className="min-w-0 flex-1"><b className="block break-words">{f.display_name}</b><span className="break-all text-sm opacity-75">@{f.username}</span></span><QuestInvite username={f.username}/></li>)}</ul>:<p className="opacity-85">{friends.length?'Você já tem missão com todo mundo da sua lista.':'Missões são com quem vocês se seguem mutuamente.'}</p>}</section>

 </section>;
}

/** The signed-in person's own profile: view by default, edit in place. Used on /perfil. */
export function MyProfile(){
 const acc=useAccount();const [profile,setProfile]=useState<SocialProfile|null>(null);const [loading,setLoading]=useState(true);const [err,setErr]=useState('');const [edit,setEdit]=useState(false);
 const load=useCallback(async()=>{if(!acc.session){setLoading(false);return;}try{setProfile(await getProfile());}catch(e){setErr(errorText(e));}finally{setLoading(false);}},[acc.session]);
 useEffect(()=>{void Promise.resolve().then(load);},[load]);
 if(!acc.session)return null;
 if(loading)return <p role="status">Carregando perfil…</p>;
 if(err)return <p role="alert">{err}</p>;
 if(!profile||edit)return <section className="space-y-4" aria-label="Editar perfil">{profile?<button className={button} onClick={()=>setEdit(false)}>← Ver perfil</button>:<div className="space-y-1"><h2 className="display text-4xl">Monte seu perfil</h2><p className="opacity-85">Escolha nome, @ e avatar. Começa privado; você decide o que mostrar.</p></div>}<Editor key={profile?.username??'new'} existing={profile} reload={async()=>{await load();window.dispatchEvent(new Event("nerdout:profile-updated"));setEdit(false);}}/></section>;
 return <ProfileView profile={profile} onRefresh={()=>void load()} onEdit={()=>setEdit(true)}/>;
}

const HOW:[string,string,string][]=[['1','Siga pessoas','Quando as duas se seguem, vira dupla.'],['2','Topem uma missão','Meta de conclusões e um prazo.'],['3','Acendam a trilha','Cada conteúdo concluído vale uma estrela.']];
function useMine(){
 const acc=useAccount();const [profile,setProfile]=useState<SocialProfile|null>(null);const [status,setStatus]=useState<SocialStatus|null>(null);const [loading,setLoading]=useState(true);
 useEffect(()=>{let alive=true;if(!acc.session){void Promise.resolve().then(()=>setLoading(false));return;}Promise.all([getProfile(),social<SocialStatus>('status')]).then(([p,st])=>{if(alive){setProfile(p);setStatus(st);}}).catch(()=>{}).finally(()=>{if(alive)setLoading(false);});return()=>{alive=false;};},[acc.session]);
 return {acc,profile,status,loading};
}
const linkFor=(p:SocialProfile|null)=>typeof window==='undefined'?'':p?profileLink(p.username):window.location.origin+(process.env.NEXT_PUBLIC_BASE_PATH??'')+'/';

/** Lateral do perfil: encontrar pessoas e convidar amigos. */
export function PeopleSidebar(){
 const {acc,profile}=useMine();
 return <aside aria-label="Pessoas" className="min-w-0 space-y-6">
  {acc.session&&<SimilarPeople/>}
  {acc.session?<Search compact/>:<section className="sx-card space-y-3 p-5"><h2 className="display text-3xl">Pessoas</h2><p className="text-sm">Entre para encontrar e seguir pessoas.</p><Link href="/entrar/" className="brut-roxo inline-flex min-h-11 items-center px-4 font-semibold">Entrar</Link></section>}
  <ShareInvite link={linkFor(profile)}/>
  <Link href="/missoes/" className="sx-card flex min-h-14 items-center justify-between gap-3 p-4 font-semibold"><span className="flex items-center gap-2"><span aria-hidden className="text-xl">☄</span>Missões em dupla</span><span aria-hidden>→</span></Link>
 </aside>;
}

/** Página própria das missões (aba Missões do menu). */
export function Missions(){
 const {acc,profile,status,loading}=useMine();
 return <main className="space-y-8">
  <h2 className="display text-3xl">Em <span className="text-roxo-claro">dupla</span></h2>
  <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
   <div className="min-w-0 space-y-6">
    {!acc.session?<section className="sx-card flex flex-wrap items-center gap-6 p-6"><div className="mission-plate"><MissionArt/></div><div className="space-y-3"><p className="max-w-md">Entre para fazer missões em dupla com quem você segue.</p><Link href="/entrar/" className="brut-roxo inline-flex min-h-12 items-center px-5 font-semibold">Entrar ou criar conta</Link></div></section>
    :loading?<p role="status">Carregando…</p>:<>
     {status&&!status.approved&&<p className="border border-white/30 p-4">Sua conta está suspensa dos recursos sociais.</p>}
     {!profile&&<Link href="/perfil/" className="sx-card flex min-h-14 items-center justify-between p-4 font-semibold">Monte seu perfil para fazer missões <span aria-hidden>→</span></Link>}
     <Quests me={profile?.username??'voce'} theme={profile?.interests.find((slug) => interestMedia(slug))}/>
     {status?.admin&&<details className="sx-card p-4"><summary className="min-h-11 cursor-pointer font-semibold">⚑ Moderação</summary><div className="mt-4"><Moderation/></div></details>}
    </>}
   </div>
   <aside className="min-w-0 space-y-6 lg:sticky lg:top-24"><section className="sx-card space-y-3 p-5"><h2 className="display text-2xl">Como funciona</h2><ol className="space-y-3 text-sm">{HOW.map(([n,t,d],i)=><li key={n} className="sx-person flex gap-3" style={{'--i':i}as CSSProperties}><span className="display grid h-9 w-9 shrink-0 place-items-center border-2 border-white bg-roxo text-xl">{n}</span><span><b className="block">{t}</b><span className="opacity-80">{d}</span></span></li>)}</ol></section>
    <Link href="/perfil/" className="sx-card flex min-h-14 items-center justify-between gap-3 p-4 font-semibold"><span>Encontrar pessoas no seu perfil</span><span aria-hidden>→</span></Link></aside>
  </div>
 </main>;
}
/** Rota antiga /comunidade/: leva para Missões. */
export function Community(){useEffect(()=>{window.location.replace((process.env.NEXT_PUBLIC_BASE_PATH??'')+'/missoes/');},[]);return <main><p role="status">Abrindo Missões… <Link href="/missoes/" className="underline">Ir agora</Link></p></main>;}
export function PublicProfile({username}:{username:string}){const acc=useAccount();return <PublicProfileSession key={(acc.session?.user.id??'visitor')+':'+username} username={username}/>;}
function PublicProfileSession({username}:{username:string}){
 const acc=useAccount();const [profile,setProfile]=useState<SocialProfile|null>(null);const [privateProfile,setPrivate]=useState(false);const [loading,setLoading]=useState(true);const [err,setErr]=useState('');
 const load=useCallback(async()=>{try{const p=await getProfile(username);setProfile(p);if(!p){const peek=await social<{private:boolean}|null>('peek',{username});setPrivate(!!peek?.private);}}catch(e){setErr(errorText(e));}finally{setLoading(false);}},[username]);useEffect(()=>{void Promise.resolve().then(load);},[load]);
 return <main className="space-y-6"><Link href="/comunidade/" className="inline-flex min-h-11 items-center underline">Comunidade</Link>{loading?<p role="status">Carregando perfil…</p>:profile?<ProfileView profile={profile} onRefresh={()=>void load()}/>:<section className="space-y-4"><ScreenHero topic="astronomia" small/><h1 className="display text-5xl">{privateProfile?'Perfil privado':'Perfil não disponível'}</h1><p>O perfil pode estar privado, em revisão ou indisponível.</p>{privateProfile&&acc.session&&<button className={button} onClick={async()=>{try{await social('follow',{username});setErr('Solicitação enviada.');}catch(e){setErr(errorText(e));}}}>Solicitar seguir</button>}</section>}{err&&<p role="status">{err}</p>}</main>;
}
