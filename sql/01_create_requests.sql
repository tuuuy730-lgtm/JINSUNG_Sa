-- 진성사 신청서 저장 표 (기도 접수 · 불사 접수 · 템플스테이 신청)
-- Supabase 대시보드 → SQL Editor 에 이 파일 내용을 통째로 붙여 넣고 Run 을 누르면 됩니다. (한 번만)
-- 홈페이지(누구나)는 "새 신청 넣기"만 할 수 있고, 읽기·고치기·지우기는 할 수 없습니다.
-- 들어온 신청은 대시보드 → Table Editor → jinseong_requests 에서 종무소 담당자만 볼 수 있습니다.

create table if not exists public.jinseong_requests (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  kind        text not null check (kind in ('prayer', 'bulsa', 'stay')),       -- 기도 / 불사 / 템플스테이
  req_no      text not null check (char_length(req_no) <= 20),                  -- 접수 번호 (예: PR-261213-1234)
  name        text not null check (char_length(name) between 1 and 20),        -- 신청인 이름
  phone       text not null check (char_length(phone) between 9 and 20),       -- 연락처
  area        text check (char_length(area) <= 30),                            -- 사는 곳 (적지 않아도 됨)
  detail      jsonb not null default '{}'::jsonb
              check (jsonb_typeof(detail) = 'object' and pg_column_size(detail) < 4000),  -- 신청서마다 다른 내용
  status      text not null default '접수' check (status in ('접수', '확인', '완료', '취소')),
  staff_memo  text                                                              -- 종무소 메모 (대시보드에서만)
);

comment on table public.jinseong_requests is '진성사 홈페이지 신청서 (기도·불사·템플스테이)';

-- 행 단위 보안 켜기: 아래 규칙에 맞는 일만 허용
alter table public.jinseong_requests enable row level security;

-- 홈페이지 방문자는 새 신청을 "넣기"만 가능 (상태는 반드시 '접수', 메모는 비워야 함)
drop policy if exists "anyone can submit a request" on public.jinseong_requests;
create policy "anyone can submit a request"
  on public.jinseong_requests
  for insert
  to anon, authenticated
  with check (status = '접수' and staff_memo is null);

-- 넣기 권한만 주고, 읽기·고치기·지우기 권한은 주지 않음
revoke all on public.jinseong_requests from anon, authenticated;
grant insert (kind, req_no, name, phone, area, detail) on public.jinseong_requests to anon, authenticated;
