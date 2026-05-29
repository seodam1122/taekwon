-- ============================================================
-- 성장 리포트 - Supabase 스키마
-- Supabase 대시보드 > SQL Editor 에 붙여넣고 실행하세요.
-- ============================================================

-- 1) 리포트 테이블
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  student_name text not null,
  grade text,
  report_year int,
  report_month int,
  created_date date,
  image_url text,
  overall_grade text,
  overall_rating int,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 학생별/기간별 조회를 위한 인덱스
create index if not exists reports_student_idx on public.reports (student_name);
create index if not exists reports_period_idx on public.reports (report_year desc, report_month desc);

-- 2) RLS 활성화
-- 이 앱은 서버 API에서 service_role 키로 접근하므로 RLS는 통과됩니다.
-- 클라이언트(anon)에서 직접 읽기를 허용하려면 아래 select 정책을 사용하세요.
alter table public.reports enable row level security;

drop policy if exists "reports_select_public" on public.reports;
create policy "reports_select_public"
  on public.reports for select
  to anon, authenticated
  using (true);

-- (insert/update/delete 는 서버의 service_role 로만 수행 → 별도 정책 불필요)

-- ============================================================
-- 3) Storage 버킷
-- 아래는 SQL로 버킷을 만드는 방법입니다.
-- (대시보드 > Storage > New bucket 으로 'reports' 버킷을 Public 으로 만들어도 됩니다.)
-- ============================================================
insert into storage.buckets (id, name, public)
values ('reports', 'reports', true)
on conflict (id) do nothing;

-- 공개 읽기 정책 (Public 버킷이면 자동 적용되지만 명시)
drop policy if exists "reports_storage_read" on storage.objects;
create policy "reports_storage_read"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'reports');
