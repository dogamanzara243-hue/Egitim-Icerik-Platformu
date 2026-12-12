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
