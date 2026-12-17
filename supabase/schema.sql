-- ============================================================
-- 老赖不赖 / 美百年门店学习 · Supabase 初始化脚本
-- 使用方式：Supabase 控制台 → SQL Editor → 新建查询 → 粘贴本文件全部内容 → Run
-- 脚本可重复执行，不会删除已有数据
-- ============================================================

create extension if not exists pgcrypto;

-- ------------------------------------------------------------
-- 1. 管理员白名单（只有列入此表的登录账号才能发布 / 修改 / 删除内容）
-- ------------------------------------------------------------
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  created_at timestamptz not null default now()
);

alter table public.admins enable row level security;

drop policy if exists "admins_select_self" on public.admins;
create policy "admins_select_self" on public.admins
  for select to authenticated
  using (user_id = auth.uid());

-- 判断当前登录用户是否为管理员（SECURITY DEFINER 避免 RLS 递归）
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admins a where a.user_id = auth.uid()
  );
$$;

grant execute on function public.is_admin() to anon, authenticated;

-- 在 SQL Editor 中执行：select public.grant_admin('admin@example.com');
-- 把已创建的 Auth 账号加入管理员白名单（仅数据库管理员可调用）
create or replace function public.grant_admin(p_email text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
begin
  select id into v_id from auth.users where lower(email) = lower(p_email) limit 1;
  if v_id is null then
    return '未找到该邮箱对应的账号，请先在 Authentication → Users 中创建用户：' || p_email;
  end if;
  insert into public.admins (user_id, email)
  values (v_id, lower(p_email))
  on conflict (user_id) do update set email = excluded.email;
  return '已设为管理员：' || lower(p_email);
end;
$$;

revoke all on function public.grant_admin(text) from public, anon, authenticated;

-- ------------------------------------------------------------
-- 2. 内容表 posts
-- ------------------------------------------------------------
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  section text not null check (section in ('cases', 'persona', 'shooting', 'editing', 'live')),
  type text not null default 'article' check (type in ('article', 'video')),
  title text not null check (char_length(title) between 1 and 80),
  summary text not null default '',
  content text not null default '',
  cover_url text,
  cover_variant int not null default 0,
  media jsonb not null default '[]'::jsonb,
  tags text[] not null default '{}',
  featured boolean not null default false,
  status text not null default 'published' check (status in ('published', 'draft')),
  author_name text,
  views int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists posts_section_created_idx on public.posts (section, created_at desc);
create index if not exists posts_status_idx on public.posts (status);

-- updated_at 自动更新
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists posts_set_updated_at on public.posts;
create trigger posts_set_updated_at
  before update on public.posts
  for each row execute function public.set_updated_at();

-- 浏览计数（只增不改，允许匿名调用）
create or replace function public.increment_post_views(p_id uuid)
returns void
language sql
security definer
set search_path = public
as $$
  update public.posts set views = views + 1 where id = p_id and status = 'published';
$$;

grant execute on function public.increment_post_views(uuid) to anon, authenticated;

-- ------------------------------------------------------------
-- 3. 行级权限（RLS）：所有人可读已发布内容，仅管理员可写
-- ------------------------------------------------------------
alter table public.posts enable row level security;

revoke all on public.posts from anon, authenticated;
grant select on public.posts to anon, authenticated;
grant insert, update, delete on public.posts to authenticated;

drop policy if exists "posts_public_read" on public.posts;
create policy "posts_public_read" on public.posts
  for select to anon, authenticated
  using (status = 'published' or public.is_admin());

drop policy if exists "posts_admin_insert" on public.posts;
create policy "posts_admin_insert" on public.posts
  for insert to authenticated
  with check (public.is_admin());

drop policy if exists "posts_admin_update" on public.posts;
create policy "posts_admin_update" on public.posts
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "posts_admin_delete" on public.posts;
create policy "posts_admin_delete" on public.posts
  for delete to authenticated
  using (public.is_admin());

-- ------------------------------------------------------------
-- 4. 实时推送（Realtime）：管理员发布后，门店端无需刷新自动出现
-- ------------------------------------------------------------
alter table public.posts replica identity full;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'posts'
  ) then
    alter publication supabase_realtime add table public.posts;
  end if;
end $$;

-- ------------------------------------------------------------
-- 5. 存储桶 media：公开读取，仅管理员可上传 / 删除
-- ------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('media', 'media', true)
on conflict (id) do update set public = true;

drop policy if exists "media_public_read" on storage.objects;
create policy "media_public_read" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'media');

drop policy if exists "media_admin_insert" on storage.objects;
create policy "media_admin_insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'media' and public.is_admin());

drop policy if exists "media_admin_update" on storage.objects;
create policy "media_admin_update" on storage.objects
  for update to authenticated
  using (bucket_id = 'media' and public.is_admin())
  with check (bucket_id = 'media' and public.is_admin());

drop policy if exists "media_admin_delete" on storage.objects;
create policy "media_admin_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'media' and public.is_admin());

-- 让 PostgREST 立即识别新函数 / 表结构
notify pgrst, 'reload schema';

-- ============================================================
-- 初始化完成后的两步（手动执行）：
--   1) Authentication → Users → Add user，创建管理员邮箱 + 密码（勾选 Auto Confirm）
--   2) 在 SQL Editor 执行：select public.grant_admin('你的管理员邮箱');
-- ============================================================
