"use client";
import { supabase } from './account';
export type Args = Record<string, string | number | boolean | null>;
export interface Theme {background:string;foreground:string;accent:string;cover:string}
export interface SharedItem {id:string;title:string;kind:string;status:string}
export interface SocialProfile {username:string;display_name:string;bio:string;interests:string[];visibility:'private'|'public';searchable:boolean;show_progress:boolean;theme:Theme;library:SharedItem[];owner:boolean;reviewed:boolean;share_formats?:string[];hidden_items?:string[];avatar_path?:string|null;cover_path?:string|null;username_change_available_at?:string}
export interface Score {xp:number;days:number;streak:number;lit:boolean;rank:string;rules:string}
export interface SocialStatus {approved:boolean;admin:boolean;dm_ready:boolean;category:string|null}
export interface SocialPost {id:number;body:string;image_path:string|null;status:string;created_at:string;username:string;display_name:string;likes:number;liked:boolean}
export interface SocialComment {id:number;body:string;username:string;display_name:string;status:string;own:boolean;created_at:string}
export interface Thread {id:string;username:string;display_name:string}
export interface Message {id:string;body:string;own:boolean;created_at:string}
export interface Relationship {incoming:string|null;outgoing:string|null;blocked:boolean;dm_allowed:boolean}
export interface Followers {followers:number;following:number;requests:{username:string;display_name:string}[]}
export interface Board {people:{username:string;display_name:string;score:Score}[];demonstration:{name:string;xp:number;simulated:true}[];note:string}
export interface ReviewQueue {profiles:{username:string;display_name:string;bio:string;interests:string[]}[];posts:{id:number;body:string;image_path:string|null}[];comments:{id:number;body:string}[];reports:{id:number;kind:string;target:string;reason:string;detail:string;evidence?:{body?:string}}[];media:{object_key:string;purpose:string}[]}

export async function social<T>(op:string,args:Args={}):Promise<T>{
 const {data,error}=await supabase().rpc('nerdout_social',{op,args});if(error)throw new Error(error.message);return data as T;
}
export async function getProfile(username?:string):Promise<SocialProfile|null>{
 const {data,error}=await supabase().rpc('nerdout_profile_get',username?{handle:username}:{});if(error)throw new Error(error.message);return data as SocialProfile|null;
}
export async function saveProfile(profile:Pick<SocialProfile,'username'|'display_name'|'bio'|'interests'|'visibility'|'searchable'|'show_progress'|'theme'|'share_formats'|'hidden_items'>){
 const {error}=await supabase().rpc('nerdout_profile_save',{input:profile});if(error)throw new Error(error.message);
}
export async function searchProfiles(term:string):Promise<SocialProfile[]>{
 const {data,error}=await supabase().rpc('nerdout_profile_search',{term});if(error)throw new Error(error.message);return data as SocialProfile[];
}
export const FORMATS=[['book','Livros'],['film','Filmes'],['series','Séries'],['game','Jogos'],['video','Vídeos'],['podcast','Podcasts'],['activity','Atividades'],['channel','Canais'],['read','Leituras']] as const;
export const STATUS_LABEL:Record<string,string>={saved:'Salvos',started:'Em andamento',done:'Concluídos'};
export const DEFAULT_THEME:Theme={background:'#17151e',foreground:'#ffffff',accent:'#8a02fc',cover:'stars'};
export function profileLink(username:string){return window.location.origin+(process.env.NEXT_PUBLIC_BASE_PATH??'')+'/u/?nome='+encodeURIComponent(username);}

/** Decode real JPEG/PNG/WebP; re-encode to strip EXIF, scripts and original metadata. */
export async function uploadSocialImage(file:File,purpose:'avatar'|'cover'|'post',uid:string):Promise<string>{
 if(file.size>8*1024*1024)throw new Error('A imagem original deve ter até 8 MB.');
 const head=new Uint8Array(await file.slice(0,16).arrayBuffer());
 const jpeg=head[0]===255&&head[1]===216;const png=head[0]===137&&head[1]===80&&head[2]===78&&head[3]===71;const webp=String.fromCharCode(...head.slice(0,4))==='RIFF'&&String.fromCharCode(...head.slice(8,12))==='WEBP';
 if(!jpeg&&!png&&!webp)throw new Error('Use uma foto JPEG, PNG ou WebP. SVG e arquivos executáveis não são aceitos.');
 const bitmap=await createImageBitmap(file);
 if(bitmap.width*bitmap.height>24_000_000||bitmap.width>12000||bitmap.height>12000){bitmap.close();throw new Error('Imagem muito grande. Reduza a resolução.');}
 const scale=Math.min(1,1600/Math.max(bitmap.width,bitmap.height));const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));const ctx=canvas.getContext('2d');if(!ctx){bitmap.close();throw new Error('Não foi possível preparar a imagem.');}
 ctx.fillStyle='#f4f0e8';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();
 const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error('Falha ao converter imagem.')),'image/jpeg',.85));
 if(blob.size>2*1024*1024)throw new Error('Reduza a imagem para até 2 MB.');
 const path=uid+'/'+crypto.randomUUID()+'.jpg';const {error}=await supabase().storage.from('nerdout-social').upload(path,blob,{contentType:'image/jpeg',upsert:false});if(error)throw new Error(error.message);
 try{await social('media_register',{object_key:path,purpose});}catch(e){await supabase().storage.from('nerdout-social').remove([path]);throw e;}
 return path;
}
/** Ensure custom text remains legible even if the owner picks low-contrast colors. */
export function readableForeground(background:string,foreground:string){
 const lum=(color:string)=>{const v=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16)/255).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4);return v[0]*.2126+v[1]*.7152+v[2]*.0722;};
 const b=lum(background),f=lum(foreground);if((Math.max(b,f)+.05)/(Math.min(b,f)+.05)>=4.5)return foreground;
 return (b+.05)/.05>1.05/(b+.05)?'#000000':'#ffffff';
}
