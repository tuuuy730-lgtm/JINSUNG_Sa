-- 진성사 '나의 동참 내역' 조회 함수 (이름 + 연락처)
-- Supabase 대시보드 → SQL Editor 에 이 파일 내용을 통째로 붙여 넣고 Run 을 누르면 됩니다. (한 번만, 02 다음에)
--
-- 접수 번호는 길어서 적어 두기도 기억하기도 어려우므로, 이름과 연락처만으로 찾습니다.
-- 홈페이지는 여전히 표(jinseong_requests)를 직접 읽을 수 없습니다.
-- 이 함수에 "신청인 이름 + 연락처"를 보내면, 둘이 함께 맞는 신청만 최근 것부터 (최대 30건) 돌려줍니다.
--   · 이름은 띄어쓰기를 빼고 비교합니다. (홍 길동 = 홍길동)
--   · 연락처는 숫자만 비교합니다. (010-1234-5678 = 01012345678)
-- 같은 연락처라도 이름이 다른 신청(예: 가족이 따로 낸 신청)은 보이지 않습니다.
-- 종무소 메모(staff_memo)와 사는 곳(area)은 돌려주지 않습니다.

create or replace function public.jinseong_lookup_name(p_name text, p_phone text)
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
           regexp_replace(coalesce(p_name, ''), '\s', '', 'g') as nm
  )
  select r.req_no, r.kind, r.created_at, r.status, r.name, r.detail
  from public.jinseong_requests r, me
  where length(me.tel) between 9 and 11
    and char_length(me.nm) between 1 and 20
    and regexp_replace(r.phone, '[^0-9]', '', 'g') = me.tel
    and regexp_replace(r.name, '\s', '', 'g') = me.nm
  order by r.created_at desc
  limit 30;
$$;

comment on function public.jinseong_lookup_name(text, text) is '나의 동참 내역: 이름 + 연락처가 함께 맞는 신청 목록';

-- 누구나 함수는 부를 수 있게 (표 자체는 여전히 못 읽음)
revoke all on function public.jinseong_lookup_name(text, text) from public;
grant execute on function public.jinseong_lookup_name(text, text) to anon, authenticated;
