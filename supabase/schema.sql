-- Eğitim İçerik Platformu - Supabase şeması
-- Supabase SQL Editor'da proje sahibi tarafından çalıştırılmalıdır.
create extension if not exists pgcrypto;

do $$ begin
  create type public.account_status as enum ('pending','approved','rejected','suspended');
exception when duplicate_object then null;
end $$;
do $$ begin
  create type public.content_status as enum ('draft','review','approved','published','archived');
exception when duplicate_object then null;
end $$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  status public.account_status not null default 'pending',
  role text not null default 'member' check (role in ('member','admin')),
  approved_by uuid references public.profiles(id),
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  audience text not null default '',
  level text not null default '',
  purpose text not null default '',
  total_duration text not null default '',
  scope_notes text not null default '',
  status public.content_status not null default 'draft',
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.modules (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  module_no integer not null check (module_no > 0),
  title text not null,
  duration text not null default '',
  learning_goals text not null default '',
  sort_order integer not null default 0,
  status public.content_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(course_id,module_no)
);
create table if not exists public.lessons (
  id uuid primary key default gen_random_uuid(),
  module_id uuid not null references public.modules(id) on delete cascade,
  lesson_no integer not null default 1,
  title text not null,
  content text not null default '',
  video_url text not null default '',
  duration text not null default '',
  sort_order integer not null default 0,
  status public.content_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(module_id,lesson_no)
);
create table if not exists public.resources (
  id uuid primary key default gen_random_uuid(),
  course_id uuid references public.courses(id) on delete cascade,
  module_id uuid references public.modules(id) on delete cascade,
  lesson_id uuid references public.lessons(id) on delete cascade,
  title text not null,
  publisher text not null default '',
  published_on date,
  url text not null default '',
  resource_type text not null default 'source',
  verification_status text not null default 'unverified',
  notes text not null default '',
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);
create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  course_id uuid references public.courses(id) on delete cascade,
  module_id uuid references public.modules(id) on delete cascade,
  lesson_id uuid references public.lessons(id) on delete cascade,
  question_text text not null,
  options jsonb not null default '[]'::jsonb,
  correct_answer jsonb,
  explanation text not null default '',
  difficulty text not null default 'medium',
  status public.content_status not null default 'draft',
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);
create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  course_id uuid references public.courses(id) on delete cascade,
  title text not null,
  body text not null default '',
  published_at timestamptz,
  status public.content_status not null default 'draft',
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);
create table if not exists public.content_batches (
  id uuid primary key default gen_random_uuid(),
  course_id uuid references public.courses(id) on delete cascade,
  module_id uuid references public.modules(id) on delete cascade,
  source_type text not null default 'manual',
  provider text not null default '',
  prompt text not null default '',
  raw_output jsonb not null default '{}'::jsonb,
  validation_report jsonb not null default '{}'::jsonb,
  status public.content_status not null default 'draft',
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);

-- Güvenli yeniden çalıştırma için eksik kolonları tamamla.
alter table public.resources add column if not exists created_by uuid references public.profiles(id);
alter table public.questions add column if not exists created_by uuid references public.profiles(id);

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path=public
as $$ select exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin' and p.status='approved') $$;
create or replace function public.is_approved_member()
returns boolean language sql stable security definer set search_path=public
as $$ select exists(select 1 from public.profiles p where p.id=auth.uid() and p.status='approved') $$;
create or replace function public.can_manage_course(cid uuid)
returns boolean language sql stable security definer set search_path=public
as $$ select public.is_admin() or exists(select 1 from public.courses c where c.id=cid and c.created_by=auth.uid()) $$;
create or replace function public.can_manage_module(mid uuid)
returns boolean language sql stable security definer set search_path=public
as $$ select public.is_admin() or exists(select 1 from public.modules m join public.courses c on c.id=m.course_id where m.id=mid and c.created_by=auth.uid()) $$;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path=public
as $$ begin
  insert into public.profiles(id,display_name,status,role)
  values(new.id,coalesce(new.raw_user_meta_data->>'display_name',''),'pending','member')
  on conflict (id) do nothing;
  return new;
end; $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.courses enable row level security;
alter table public.modules enable row level security;
alter table public.lessons enable row level security;
alter table public.resources enable row level security;
alter table public.questions enable row level security;
alter table public.announcements enable row level security;
alter table public.content_batches enable row level security;

drop policy if exists profile_select on public.profiles;
drop policy if exists profile_admin_all on public.profiles;
create policy profile_select on public.profiles for select to authenticated using (id=auth.uid() or public.is_admin());
create policy profile_admin_all on public.profiles for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists courses_select on public.courses;
drop policy if exists courses_insert on public.courses;
drop policy if exists courses_update on public.courses;
drop policy if exists courses_delete on public.courses;
create policy courses_select on public.courses for select to authenticated using (public.is_approved_member() and (status='published' or public.is_admin() or created_by=auth.uid()));
create policy courses_insert on public.courses for insert to authenticated with check (public.is_approved_member() and created_by=auth.uid());
create policy courses_update on public.courses for update to authenticated using (public.is_admin() or (created_by=auth.uid() and public.is_approved_member())) with check (public.is_admin() or (created_by=auth.uid() and public.is_approved_member()));
create policy courses_delete on public.courses for delete to authenticated using (public.is_admin());

drop policy if exists modules_select on public.modules;
drop policy if exists modules_manage on public.modules;
create policy modules_select on public.modules for select to authenticated using (public.is_approved_member() and (public.is_admin() or exists(select 1 from public.courses c where c.id=course_id and (c.status='published' or c.created_by=auth.uid()))));
create policy modules_manage on public.modules for all to authenticated using (public.is_approved_member() and public.can_manage_course(course_id)) with check (public.is_approved_member() and public.can_manage_course(course_id));

drop policy if exists lessons_select on public.lessons;
drop policy if exists lessons_manage on public.lessons;
create policy lessons_select on public.lessons for select to authenticated using (public.is_approved_member() and (public.is_admin() or exists(select 1 from public.modules m join public.courses c on c.id=m.course_id where m.id=module_id and (c.status='published' or c.created_by=auth.uid()))));
create policy lessons_manage on public.lessons for all to authenticated using (public.is_approved_member() and public.can_manage_module(module_id)) with check (public.is_approved_member() and public.can_manage_module(module_id));

drop policy if exists resources_access on public.resources;
create policy resources_access on public.resources for all to authenticated
using (public.is_approved_member() and (public.is_admin() or created_by=auth.uid() or (course_id is not null and public.can_manage_course(course_id)) or (module_id is not null and public.can_manage_module(module_id)) or (lesson_id is not null and exists(select 1 from public.lessons l where l.id=lesson_id and public.can_manage_module(l.module_id)))))
with check (public.is_approved_member() and (public.is_admin() or created_by=auth.uid() or (course_id is not null and public.can_manage_course(course_id)) or (module_id is not null and public.can_manage_module(module_id)) or (lesson_id is not null and exists(select 1 from public.lessons l where l.id=lesson_id and public.can_manage_module(l.module_id)))));

drop policy if exists questions_access on public.questions;
create policy questions_access on public.questions for all to authenticated
using (public.is_approved_member() and (public.is_admin() or created_by=auth.uid() or (course_id is not null and public.can_manage_course(course_id)) or (module_id is not null and public.can_manage_module(module_id)) or (lesson_id is not null and exists(select 1 from public.lessons l where l.id=lesson_id and public.can_manage_module(l.module_id)))))
with check (public.is_approved_member() and (public.is_admin() or created_by=auth.uid() or (course_id is not null and public.can_manage_course(course_id)) or (module_id is not null and public.can_manage_module(module_id)) or (lesson_id is not null and exists(select 1 from public.lessons l where l.id=lesson_id and public.can_manage_module(l.module_id)))));

drop policy if exists announcements_select on public.announcements;
drop policy if exists announcements_admin on public.announcements;
create policy announcements_select on public.announcements for select to authenticated using (public.is_approved_member() and (status='published' or public.is_admin()));
create policy announcements_admin on public.announcements for all to authenticated using (public.is_admin()) with check (public.is_admin());

alter table public.content_batches add column if not exists review_notes text not null default '';
alter table public.content_batches add column if not exists reviewed_by uuid references public.profiles(id);
alter table public.content_batches add column if not exists reviewed_at timestamptz;
drop policy if exists content_batches_access on public.content_batches;
create policy content_batches_access on public.content_batches for all to authenticated
using (public.is_approved_member() and (public.is_admin() or created_by=auth.uid()))
with check (public.is_approved_member() and (public.is_admin() or created_by=auth.uid()));

grant usage on schema public to authenticated;
grant select, insert, update, delete on public.profiles, public.courses, public.modules, public.lessons, public.resources, public.questions, public.announcements, public.content_batches to authenticated;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.is_approved_member() to authenticated;
grant execute on function public.can_manage_course(uuid) to authenticated;
grant execute on function public.can_manage_module(uuid) to authenticated;

-- İlk yönetici hesabıyla kaydolduktan sonra profiles tablosundaki UUID'yi alın.
-- Aşağıdaki sorguyu SQL Editor'da kendi UUID'nizle çalıştırın:
-- update public.profiles set role='admin', status='approved', approved_at=now() where id='AUTH-USER-UUID';


-- Onaylanan içeriklerin idempotent aktarımı için ek şema
alter table public.content_batches
  add column if not exists imported_at timestamptz,
  add column if not exists imported_course_id uuid references public.courses(id),
  add column if not exists import_report jsonb not null default '{}'::jsonb;

alter table public.resources
  add column if not exists source_batch_id uuid references public.content_batches(id) on delete set null,
  add column if not exists source_item_key text;

alter table public.questions
  add column if not exists source_batch_id uuid references public.content_batches(id) on delete set null,
  add column if not exists source_item_key text;

create unique index if not exists resources_batch_item_unique
  on public.resources(source_batch_id, source_item_key)
  where source_batch_id is not null and source_item_key is not null;

create unique index if not exists questions_batch_item_unique
  on public.questions(source_batch_id, source_item_key)
  where source_batch_id is not null and source_item_key is not null;
