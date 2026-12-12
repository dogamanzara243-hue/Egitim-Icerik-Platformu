-- Modül bazlı NotebookLM video üretim ve uzman inceleme kaydı
create table if not exists public.module_videos (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  module_id uuid not null unique references public.modules(id) on delete cascade,
  created_by uuid not null references public.profiles(id),
  source_package text not null default '',
  notebook_prompt text not null default '',
  package_generated_at timestamptz,
  notebook_url text not null default '',
  video_url text not null default '',
  review_status text not null default 'not_started'
    check (review_status in ('not_started','package_ready','video_added','expert_review','approved')),
  review_notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.module_videos enable row level security;
drop policy if exists module_videos_select on public.module_videos;
drop policy if exists module_videos_manage on public.module_videos;

create policy module_videos_select on public.module_videos
for select to authenticated
using (
  public.is_approved_member()
  and (
    public.can_manage_module(module_id)
    or exists (
      select 1 from public.modules m
      join public.courses c on c.id=m.course_id
      where m.id=module_videos.module_id and c.status='published'
    )
  )
);

create policy module_videos_manage on public.module_videos
for all to authenticated
using (public.is_approved_member() and public.can_manage_module(module_id))
with check (public.is_approved_member() and public.can_manage_module(module_id) and created_by=auth.uid());

grant select, insert, update, delete on public.module_videos to authenticated;
