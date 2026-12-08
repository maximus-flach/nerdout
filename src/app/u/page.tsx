"use client";
import {Suspense}from'react';
import {useSearchParams}from'next/navigation';
import {PublicProfile}from'@/components/Social';
function Profile(){const username=useSearchParams().get('nome')??'';return username?<PublicProfile key={username} username={username}/>:<main><h1 className="display text-5xl">Perfil</h1><p>Abra um link de perfil ou procure alguém na Comunidade.</p></main>;}
export default function Page(){return <Suspense fallback={<p>Carregando…</p>}><Profile/></Suspense>;}
