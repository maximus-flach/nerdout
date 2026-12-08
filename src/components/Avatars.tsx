"use client";
import {useEffect,useState,type CSSProperties,type ReactNode} from 'react';
import {supabase} from '@/lib/account';
import {Constellation} from './SocialFx';

/** Original animated avatars drawn in SVG (no third-party GIFs, no licensing risk). */
export const PRESETS:[string,string][]=[['planet','Planeta'],['rocket','Foguete'],['book','Livro'],['controller','Controle'],['guitar','Violão'],['ball','Bola'],['dino','Dino'],['atom','Átomo']];

function Art({id}:{id:string}):ReactNode{
 switch(id){
  case 'planet':return <g><g className="av-spin-slow"><circle cx="50" cy="50" r="40" fill="none" stroke="#ffffff30" strokeDasharray="2 5"/><circle cx="90" cy="50" r="4" fill="#ffb21d"/></g><circle cx="50" cy="50" r="20" fill="#ff5d8f"/><path d="M32 44c10 4 26 4 36 0" stroke="#ffffff70" strokeWidth="3" fill="none"/><ellipse cx="50" cy="52" rx="34" ry="9" fill="none" stroke="#ffcb3d" strokeWidth="3.5" className="av-ring"/></g>;
  case 'rocket':return <g className="av-bob"><path d="M50 14c12 10 16 26 12 44H38c-4-18 0-34 12-44z" fill="#f6f0e4" stroke="#1d1830" strokeWidth="2.5"/><circle cx="50" cy="36" r="6" fill="#2aabee" stroke="#1d1830" strokeWidth="2.5"/><path d="M38 50l-10 12h12zM62 50l10 12H60z" fill="#ff5d8f" stroke="#1d1830" strokeWidth="2.5"/><path d="M42 60c2 10 6 16 8 22 2-6 6-12 8-22z" fill="#ffb21d" className="av-flame"/></g>;
  case 'book':return <g><path d="M18 30c12-4 22-2 32 6v42c-10-8-20-10-32-6z" fill="#f6f0e4" stroke="#1d1830" strokeWidth="2.5"/><g className="av-page"><path d="M50 36c10-8 20-10 32-6v42c-12-4-22-2-32 6z" fill="#ebe1cc" stroke="#1d1830" strokeWidth="2.5"/></g><g className="av-sparkle"><path d="M70 14l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#ffcb3d"/><path d="M28 16l1.5 3 3 1.5-3 1.5-1.5 3-1.5-3-3-1.5 3-1.5z" fill="#b66dff"/></g></g>;
  case 'controller':return <g className="av-wiggle"><rect x="16" y="36" width="68" height="34" rx="17" fill="#f6f0e4" stroke="#1d1830" strokeWidth="2.5"/><path d="M30 46v14M23 53h14" stroke="#1d1830" strokeWidth="4" strokeLinecap="round"/><circle cx="66" cy="48" r="4" fill="#ff5d8f" className="av-blink"/><circle cx="74" cy="56" r="4" fill="#2aabee" className="av-blink2"/></g>;
  case 'guitar':return <g className="av-strum"><rect x="56" y="10" width="8" height="40" fill="#8a5a2b" stroke="#1d1830" strokeWidth="2" transform="rotate(30 60 30)"/><circle cx="44" cy="62" r="16" fill="#ffb21d" stroke="#1d1830" strokeWidth="2.5"/><circle cx="34" cy="74" r="12" fill="#ffb21d" stroke="#1d1830" strokeWidth="2.5"/><circle cx="41" cy="66" r="5" fill="#1d1830"/><g className="av-notes"><path d="M74 60v-12l8-2v12" stroke="#fff" strokeWidth="2.5" fill="none"/><circle cx="72" cy="60" r="3" fill="#fff"/><circle cx="80" cy="58" r="3" fill="#fff"/></g></g>;
  case 'ball':return <g><ellipse cx="50" cy="84" rx="16" ry="4" fill="#0006" className="av-shadow"/><g className="av-bounce"><circle cx="50" cy="44" r="20" fill="#fff" stroke="#1d1830" strokeWidth="2.5"/><path d="M50 34l9 6-3 10H44l-3-10z" fill="#1d1830"/><path d="M50 24v10M59 40l10-4M56 50l6 9M44 50l-6 9M41 40l-10-4" stroke="#1d1830" strokeWidth="2"/></g></g>;
  case 'dino':return <g className="av-bob"><path d="M22 70c0-16 10-26 26-26h8c8 0 12-10 12-18 0-6 8-8 12-2 4 6 0 14-6 18 6 4 8 12 6 20-2 10-10 14-20 14H34z" fill="#3ccf7a" stroke="#1d1830" strokeWidth="2.5"/><circle cx="74" cy="26" r="2.5" fill="#1d1830" className="av-blink"/><path d="M36 78v8M54 78v8" stroke="#1d1830" strokeWidth="5" strokeLinecap="round"/><path d="M30 48l4-6 4 5 4-6 4 5" fill="none" stroke="#1d1830" strokeWidth="2"/></g>;
  case 'atom':return <g><circle cx="50" cy="50" r="6" fill="#ff5d8f"/>{[0,60,120].map((r,i)=><g key={r} transform={`rotate(${r} 50 50)`}><ellipse cx="50" cy="50" rx="34" ry="12" fill="none" stroke="#b66dff" strokeWidth="2.5"/><circle r="4" fill="#ffcb3d" className="av-electron" style={{offsetPath:'path("M16 50a34 12 0 1 0 68 0a34 12 0 1 0-68 0")','--d':`${i*-0.7}s`}as CSSProperties}/></g>)}</g>;
 }
 return null;
}

export function PresetAvatar({id,size=112,background='#17151e',accent='#8a02fc',label}:{id:string;size?:number;background?:string;accent?:string;label:string}){
 return <svg role="img" aria-label={label} viewBox="0 0 100 100" width={size} height={size} className="sx-const av shrink-0" style={{background,borderColor:accent}}><Art id={id}/></svg>;
}

const urlCache=new Map<string,string>();
export function UploadedAvatar({path,size,accent,label}:{path:string;size:number;accent:string;label:string}){
 const [src,setSrc]=useState<string|null>(urlCache.get(path)??null);
 useEffect(()=>{if(urlCache.has(path))return;let alive=true;supabase().storage.from('nerdout-social').createSignedUrl(path,3600).then(({data})=>{if(data){urlCache.set(path,data.signedUrl);if(alive)setSrc(data.signedUrl);}});return()=>{alive=false;};},[path]);
 // eslint-disable-next-line @next/next/no-img-element
 return src?<img src={src} alt={label} width={size} height={size} className="av-photo shrink-0 rounded-full object-cover" style={{width:size,height:size,border:`3px solid ${accent}`}}/>:<span className="shrink-0 animate-pulse rounded-full bg-card2" style={{width:size,height:size,border:`3px solid ${accent}`}} aria-label={label}/>;
}

/** Single entry point: preview data URL > uploaded file > preset > constellation. */
export function Avatar({username,theme,avatarPath,preview,size=112,label}:{username:string;theme?:{background?:string;accent?:string;avatar?:string};avatarPath?:string|null;preview?:string|null;size?:number;label?:string}){
 const accent=theme?.accent??'#8a02fc',background=theme?.background??'#17151e',kind=theme?.avatar??'constellation';const l=label??('Avatar de @'+username);
 // eslint-disable-next-line @next/next/no-img-element
 if(kind==='upload'&&preview)return <img src={preview} alt={l} width={size} height={size} className="av-photo shrink-0 rounded-full object-cover" style={{width:size,height:size,border:`3px solid ${accent}`}}/>;
 if(kind==='upload'&&avatarPath)return <UploadedAvatar path={avatarPath} size={size} accent={accent} label={l}/>;
 if(PRESETS.some(([k])=>k===kind))return <PresetAvatar id={kind} size={size} background={background} accent={accent} label={l}/>;
 return <Constellation seed={username||'nerdout'} size={size} accent={accent} background={background} label={l}/>;
}

/** Decode JPEG/PNG/WebP/GIF, crop to a centered square, re-encode as JPEG: strips EXIF/GPS and any embedded payload. */
export async function prepareAvatar(file:File):Promise<{blob:Blob;url:string}>{
 if(file.size>10*1024*1024)throw new Error('A imagem deve ter até 10 MB.');
 const head=new Uint8Array(await file.slice(0,16).arrayBuffer());
 const jpeg=head[0]===255&&head[1]===216,png=head[0]===137&&head[1]===80,gif=head[0]===71&&head[1]===73&&head[2]===70,webp=String.fromCharCode(...head.slice(0,4))==='RIFF'&&String.fromCharCode(...head.slice(8,12))==='WEBP';
 if(!jpeg&&!png&&!gif&&!webp)throw new Error('Use JPEG, PNG, WebP ou GIF.');
 const bmp=await createImageBitmap(file);if(bmp.width>12000||bmp.height>12000){bmp.close();throw new Error('Imagem grande demais.');}
 const side=Math.min(bmp.width,bmp.height),out=Math.min(512,side);const c=document.createElement('canvas');c.width=c.height=out;const ctx=c.getContext('2d')!;
 ctx.fillStyle='#17151e';ctx.fillRect(0,0,out,out);ctx.drawImage(bmp,(bmp.width-side)/2,(bmp.height-side)/2,side,side,0,0,out,out);bmp.close();
 const blob=await new Promise<Blob>((ok,no)=>c.toBlob(b=>b?ok(b):no(new Error('Falha ao converter.')),'image/jpeg',.86));
 return {blob,url:URL.createObjectURL(blob)};
}
export async function uploadAvatar(blob:Blob,uid:string,previous?:string|null):Promise<string>{
 const path=uid+'/'+crypto.randomUUID()+'.jpg';const sb=supabase();
 const {error}=await sb.storage.from('nerdout-social').upload(path,blob,{contentType:'image/jpeg',upsert:false});if(error)throw new Error(error.message.includes('row-level')?'Envio de foto não permitido para esta conta ou limite diário atingido.':error.message);
 const {error:e2}=await sb.rpc('nerdout_avatar_register',{p_key:path});if(e2){await sb.storage.from('nerdout-social').remove([path]);throw new Error(e2.message);}
 if(previous&&previous!==path)await sb.storage.from('nerdout-social').remove([previous]);
 return path;
}
