-- Ders bazında seviye, teknik derinlik ve video/eğitmen materyali alanları
alter table public.courses
  add column if not exists msb_academi_metadata jsonb not null default '{}'::jsonb;
alter table public.lessons
  add column if not exists level text not null default '',
  add column if not exists technical_depth text not null default '',
  add column if not exists learning_objectives jsonb not null default '[]'::jsonb,
  add column if not exists summary text not null default '',
  add column if not exists instructor_notes text not null default '',
  add column if not exists narration_script text not null default '',
  add column if not exists storyboard jsonb not null default '[]'::jsonb,
  add column if not exists key_terms jsonb not null default '[]'::jsonb,
  add column if not exists assessment_questions jsonb not null default '[]'::jsonb,
  add column if not exists source_gaps jsonb not null default '[]'::jsonb;

comment on column public.lessons.level is 'Ders seviyesi: Temel, Orta, İleri veya Uzman';
comment on column public.lessons.technical_depth is 'Dersin teknik ayrıntı düzeyi';
comment on column public.lessons.storyboard is 'Ders videosu için sahne ve görsel planı';
comment on column public.lessons.narration_script is 'Videoda okunacak seslendirme metni';
