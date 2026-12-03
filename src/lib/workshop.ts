import vectors from '@/data/workshop-index.json';
import topics from '@/data/guide-index.json';
import { ACTIVITIES, type Item } from './catalog';
import { allowedItem } from './reco';
import type { State } from './store';

const embeddings: Record<string, number[]> = vectors;
const themeVectors: Record<string, number[]> = topics;
export const STYLES: Record<string,string> = { criacao:'Criação', experimento:'Experimento', observacao:'Observação', jogo:'Jogo', colaboracao:'Em grupo', leitura:'Leitura crítica', historia:'História' };

/** At click time, rank reviewed candidates with the model-generated embeddings. */
export function workshopPicks(s: State, theme: string, selected?: Item, pool = ACTIVITIES): Item[] {
  const vector = selected ? embeddings[selected.id] : themeVectors[theme];
  if (!vector) return [];
  const scores = pool.flatMap(it => {
    const v = embeddings[it.id];
    const history = s.items[it.id];
    if (!v || it.kind !== 'activity' || it.id === selected?.id || !it.interests.includes(theme) || !allowedItem(it,s) || history?.dismissed || history?.rating === -1 || history?.status === 'done') return [];
    const similarity = v.reduce((sum,x,i) => sum + x*vector[i],0);
    return [{it, score: similarity + (it.materials ? .12 : 0) + (history?.status === 'started' ? .12 : 0)}];
  }).sort((a,b) => b.score-a.score || a.it.id.localeCompare(b.it.id));
  const result: Item[] = [];
  const used = new Set(selected?.activityStyle ? [selected.activityStyle] : []);
  for (const {it} of scores) {
    if (it.activityStyle && !used.has(it.activityStyle)) { used.add(it.activityStyle); result.push(it); }
    if (result.length >= 3) return result;
  }
  return [...result,...scores.map(x=>x.it).filter(it=>!result.includes(it))].slice(0,3);
}
