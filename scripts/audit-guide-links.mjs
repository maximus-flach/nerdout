import fs from 'node:fs/promises';
const read = async p => JSON.parse(await fs.readFile(new URL(p, import.meta.url), 'utf8'));
const [{ interests }, vectors] = await Promise.all([read('../src/data/catalog.json'), read('../src/data/guide-index.json')]);
for (const topic of interests) {
  const v = vectors[topic.slug];
  if (!v) continue;
  const candidates = interests.filter(t => t.slug !== topic.slug && vectors[t.slug] && !topic.related.includes(t.slug))
    .map(t => ({ slug: t.slug, score: v.reduce((sum, x, i) => sum + x * vectors[t.slug][i], 0) }))
    .sort((a, b) => b.score - a.score).slice(0, 3).filter(t => t.score >= .5);
  if (candidates.length) console.log(JSON.stringify({ topic: topic.slug, revisar: candidates }));
}
