import fs from 'node:fs/promises';
import { env, pipeline } from '@huggingface/transformers';
env.cacheDir = process.env.NERDOUT_MODEL_CACHE || './.next/model-cache';
const catalog = JSON.parse(await fs.readFile(new URL('../src/data/catalog.json', import.meta.url), 'utf8'));
const model = await pipeline('feature-extraction', 'Xenova/paraphrase-multilingual-MiniLM-L12-v2', { dtype: 'q8', revision: '2c4055b12046f11709e9df2c122e59ffbdc2f900' });
const topics = {};
for (let i = 0; i < catalog.interests.length; i += 12) {
  const batch = catalog.interests.slice(i, i + 12);
  const result = await model(batch.map(x => `${x.name}. ${x.kw}. ${x.why}`), { pooling: 'mean', normalize: true });
  result.tolist().forEach((v, n) => topics[batch[n].slug] = v.map(x => Math.round(x * 10000) / 10000));
}
await fs.writeFile(new URL('../src/data/guide-index.json', import.meta.url), JSON.stringify(topics));
console.log(`Indexados ${Object.keys(topics).length} temas`);
