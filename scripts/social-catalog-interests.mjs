// Gera supabase/020b-catalog-interests.sql a partir de src/data/catalog.json:
// - nerdout_interests (nome → slug dos kits)
// - nerdout_social_catalog: insere itens novos; nos existentes só atualiza interests (nunca apaga nem mexe em idade)
// Uso: node scripts/social-catalog-interests.mjs   (rodar depois de ampliar o catálogo e aplicar com apply_sql.py)
import fs from "node:fs";
const cat = JSON.parse(fs.readFileSync(new URL("../src/data/catalog.json", import.meta.url), "utf8"));
const q = (s) => "'" + String(s).replace(/'/g, "''") + "'";
const ok = (s) => /^[a-z0-9-]{1,50}$/.test(s);
const rows = cat.items.map((i) => `(${q(i.id)},${q(i.title.slice(0, 300))},${q(i.kind)},${Number.isFinite(i.minAge) ? Math.round(i.minAge) : 18},array[${(i.interests || []).filter(ok).map(q).join(",")}]::text[])`);
const names = cat.interests.filter((i) => ok(i.slug)).map((i) => `(${q(i.slug)},${q(i.name)})`);
const sql = `-- GERADO por scripts/social-catalog-interests.mjs a partir de src/data/catalog.json (${rows.length} itens, ${names.length} kits).
begin;
insert into public.nerdout_interests(slug,name) values
${names.join(",\n")}
on conflict (slug) do update set name=excluded.name;
insert into public.nerdout_social_catalog(id,title,kind,min_age,interests) values
${rows.join(",\n")}
on conflict (id) do update set interests=excluded.interests
  where nerdout_social_catalog.interests is distinct from excluded.interests;
commit;
select count(*) filter (where cardinality(interests)>0) as com_interesses, count(*) as total from public.nerdout_social_catalog;
`;
fs.writeFileSync(new URL("../supabase/020b-catalog-interests.sql", import.meta.url), sql);
console.log("ok:", rows.length, "itens,", names.length, "kits");
