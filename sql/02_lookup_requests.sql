-- 진성사 '나의 동참 내역' 조회 함수
-- Supabase 대시보드 → SQL Editor 에 이 파일 내용을 통째로 붙여 넣고 Run 을 누르면 됩니다. (한 번만, 01 다음에)
--
-- 홈페이지는 여전히 표(jinseong_requests)를 직접 읽을 수 없습니다.
-- 대신 이 함수에 "접수 번호 + 연락처"를 함께 보내면,
--   1) 그 둘이 맞는 신청이 실제로 있을 때만
--   2) 같은 연락처로 접수한 내역을 최근 것부터 (최대 30건) 돌려줍니다.
-- 둘 중 하나라도 틀리면 빈 목록을 돌려주므로, 남의 연락처만 알아서는 볼 수 없습니다.
-- 종무소 메모(staff_memo)와 사는 곳(area)은 돌려주지 않습니다.

create or replace function public.jinseong_lookup(p_no text, p_phone text)
returns table (
  req_no     text,
  kind       text,
  created_at timestamptz,
  status     text,
  name       text,
  detail     jsonb
)
language sql
stable
security definer
set search_path = public
as $$
  with me as (
    select regexp_replace(p_phone, '[^0-9]', '', 'g') as tel,
           upper(btrim(p_no)) as no
  ),
  ok as (   -- 접수 번호와 연락처가 함께 맞는 신청이 있는지
    select 1
    from public.jinseong_requests r, me
    where upper(r.req_no) = me.no
      and regexp_replace(r.phone, '[^0-9]', '', 'g') = me.tel
      and length(me.tel) between 9 and 11
    limit 1
  )
  select r.req_no, r.kind, r.created_at, r.status, r.name, r.detail
  from public.jinseong_requests r, me
  where exists (select 1 from ok)
    and regexp_replace(r.phone, '[^0-9]', '', 'g') = me.tel
  order by r.created_at desc
  limit 30;
$$;

comment on function public.jinseong_lookup(text, text) is '나의 동참 내역: 접수 번호 + 연락처가 맞으면 같은 연락처의 신청 목록';

-- 누구나 함수는 부를 수 있게 (표 자체는 여전히 못 읽음)
revoke all on function public.jinseong_lookup(text, text) from public;
grant execute on function public.jinseong_lookup(text, text) to anon, authenticated;
