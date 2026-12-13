// Gera supabase/020b-catalog-interests.sql: copia os interesses de cada item do catálogo para nerdout_social_catalog
// (missões temáticas contam concluídos do tema). Só atualiza a coluna interests; não cria nem apaga itens.
// Uso: node scripts/social-catalog-interests.mjs
import fs from "node:fs";
const cat = JSON.parse(fs.readFileSync(new URL("../src/data/catalog.json", import.meta.url), "utf8"));
const q = (s) => "'" + String(s).replace(/'/g, "''") + "'";
const ok = (s) => /^[a-z0-9-]{1,50}$/.test(s);
const rows = cat.items.filter((i) => i.interests?.length).map((i) => `(${q(i.id)},array[${i.interests.filter(ok).map(q).join(",")}]::text[])`);
const names = cat.interests.filter((i) => ok(i.slug)).map((i) => `(${q(i.slug)},${q(i.name)})`);
const sql = `-- GERADO por scripts/social-catalog-interests.mjs a partir de src/data/catalog.json (${rows.length} itens).\nbegin;\ninsert into public.nerdout_interests(slug,name) values\n${names.join(",\n")}\non conflict (slug) do update set name=excluded.name;\nupdate public.nerdout_social_catalog c set interests=v.i from (values\n${rows.join(",\n")}\n) v(id,i) where c.id=v.id and c.interests is distinct from v.i;\ncommit;\nselect count(*) filter (where cardinality(interests)>0) as com_interesses, count(*) as total from public.nerdout_social_catalog;\n`;
fs.writeFileSync(new URL("../supabase/020b-catalog-interests.sql", import.meta.url), sql);
console.log("ok:", rows.length, "itens");
