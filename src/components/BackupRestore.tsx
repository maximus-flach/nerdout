"use client";
import { useState } from 'react';
import { restoreBackup } from '@/lib/store';
export function BackupRestore() {
 const [text,setText]=useState(''); const [message,setMessage]=useState('');
 return <section className="space-y-3 border-2 border-white/40 p-5">
  <h2 className="display text-2xl">Restaurar biblioteca</h2>
  <p className="text-sm text-white/75">Substitui o perfil neste aparelho. Baixe o backup atual antes. Conteúdos externos salvos de temas abertos não são restaurados: apenas registros e itens do catálogo são preservados.</p>
  <label className="block">Restaurar backup JSON<input aria-label="Restaurar backup JSON" type="file" accept="application/json,.json" className="mt-2 block min-h-12 max-w-full" onChange={async e=>{setMessage('');setText('');const file=e.target.files?.[0]; if(!file)return; if(file.size>5_000_000){setMessage('Arquivo maior que 5 MB.');return;}try{const raw=await file.text();const p=JSON.parse(raw);if(p.v!==1||!p.items||!p.interests)throw Error();setText(raw);}catch{setMessage('Backup inválido. Nenhum dado foi alterado.');}}}/></label>
  {text&&<button className="brut-roxo min-h-12 px-4" onClick={()=>{try{restoreBackup(text);setText('');setMessage('Backup restaurado neste aparelho.');}catch{setMessage('Não foi possível restaurar. Confira o arquivo e a permissão de armazenamento.');}}}>Confirmar restauração</button>}
  <p role="status">{message}</p>
 </section>;
}
