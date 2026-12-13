"use client";
import { supabase } from './account';
export type Args = Record<string, string | number | boolean | null>;
export interface Theme {background:string;foreground:string;accent:string;cover:string;avatar?:string;room?:'public'|'private'}
export interface SharedItem {id:string;title:string;kind:string;status:string}
export interface SocialProfile {username:string;display_name:string;bio:string;interests:string[];visibility:'private'|'public';searchable:boolean;show_progress:boolean;theme:Theme;library:SharedItem[];owner:boolean;avatar_path?:string|null;can_upload?:boolean;share_formats?:string[];hidden_items?:string[];username_change_available_at?:string}
export interface Score {xp:number;days:number;streak:number;lit:boolean;rank:string;rules:string}
export interface SocialStatus {approved:boolean;admin:boolean}
export interface Relationship {incoming:string|null;outgoing:string|null;blocked:boolean;mutual:boolean}
export interface Followers {followers:number;following:number;requests:{username:string;display_name:string}[]}
export interface Board {people:{username:string;display_name:string;score:Score}[];demonstration:{name:string;xp:number;simulated:true}[];note:string}
export interface ReviewQueue {reports:{id:number;kind:string;target:string;reason:string;detail:string}[]}
export interface Friend {username:string;display_name:string}
export interface Quest {id:number;goal:number;days:number;theme?:string|null;status:'invited'|'active'|'finished';mine:boolean;partner:string;partner_name:string;ends_at:string;me:number;them:number}
/** Fase 5 (020): pessoas parecidas com explicação e conexões; interesses vêm como NOME (igual ao perfil). */
export interface Similar {username:string;display_name:string;theme:Theme;avatar_path?:string|null;shared:string[];room:boolean;both_did:string[]}
export interface Affinity {people:Similar[];hidden?:number;reason?:'profile'|'age'}
export interface Connection {username:string;display_name:string;theme?:Theme;avatar_path?:string|null;mutual:boolean;following:boolean;shared:string[]}

export async function social<T>(op:string,args:Args={}):Promise<T>{
 const {data,error}=await supabase().rpc('nerdout_social',{op,args});if(error)throw new Error(error.message);return data as T;
}
export async function community<T>(op:string,args:Args={}):Promise<T>{
 const {data,error}=await supabase().rpc('nerdout_community',{op,args});if(error)throw new Error(error.message);return data as T;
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
export const DEFAULT_THEME:Theme={background:'#17151e',foreground:'#ffffff',accent:'#8a02fc',cover:'stars',avatar:'constellation'};
export function profileLink(username:string){return window.location.origin+(process.env.NEXT_PUBLIC_BASE_PATH??'')+'/u/?nome='+encodeURIComponent(username);}

/** Ensure custom text remains legible even if the owner picks low-contrast colors. */
export function readableForeground(background:string,foreground:string){
 const lum=(color:string)=>{const v=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16)/255).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4);return v[0]*.2126+v[1]*.7152+v[2]*.0722;};
 const b=lum(background),f=lum(foreground);if((Math.max(b,f)+.05)/(Math.min(b,f)+.05)>=4.5)return foreground;
 return (b+.05)/.05>1.05/(b+.05)?'#000000':'#ffffff';
}
