// 由 src/data/seed.json 生成 supabase/seed.sql（示例内容，可重复执行）
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = join(__dirname, '..')
const posts = JSON.parse(readFileSync(join(root, 'src/data/seed.json'), 'utf8'))

/** SQL 字符串字面量转义 */
const s = (v) => `'${String(v).replace(/'/g, "''")}'`
const j = (v) => `${s(JSON.stringify(v))}::jsonb`
const arr = (v) =>
  v && v.length ? `ARRAY[${v.map(s).join(', ')}]::text[]` : `'{}'::text[]`

const rows = posts.map((p) => {
  return `  (
    ${s(p.id)}, ${s(p.section)}, ${s(p.type)}, ${s(p.title)}, ${s(p.summary)}, ${s(p.content)},
    ${p.cover_url ? s(p.cover_url) : 'NULL'}, ${Number(p.cover_variant) || 0}, ${j(p.media)}, ${arr(p.tags)},
    ${p.featured ? 'true' : 'false'}, ${s(p.status)}, ${p.author_name ? s(p.author_name) : 'NULL'},
    ${Number(p.views) || 0}, ${s(p.created_at)}, ${s(p.updated_at)}
  )`
})

const sql = `-- ============================================================
-- 老赖不赖 / 美百年门店学习 · 示例内容种子数据（可重复执行）
-- 在 Supabase SQL Editor 中，先执行 schema.sql，再执行本文件
-- 由 scripts/gen-seed-sql.mjs 自动生成，请勿手工修改
-- ============================================================

insert into public.posts
  (id, section, type, title, summary, content, cover_url, cover_variant, media, tags, featured, status, author_name, views, created_at, updated_at)
values
${rows.join(',\n')}
on conflict (id) do nothing;

notify pgrst, 'reload schema';
`
writeFileSync(join(root, 'supabase', 'seed.sql'), sql)
console.log('已生成 supabase/seed.sql，共', posts.length, '篇示例内容')
