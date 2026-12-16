-- 진성사 관리자 페이지(pages/admin.html)용 설정
-- Supabase 대시보드 → SQL Editor 에 이 파일 내용을 통째로 붙여 넣고 Run 을 누르면 됩니다. (한 번만, 01~03 다음에)
--
-- ★ 실행하기 전에 꼭: 바로 아래 '여기에-관리자-비밀번호' 를 실제로 쓸 비밀번호(8자 이상)로 바꿔 주세요.
--   바꾸지 않으면 관리자 페이지에 들어갈 수 없습니다.
--   비밀번호는 이 파일을 저장하지 말고, Supabase 에서 Run 만 한 뒤 붙여 넣은 글은 지워 두세요.
--   (나중에 비밀번호를 바꿀 때는 관리자 페이지의 '비밀번호 바꾸기'를 쓰거나, 아래 1번 부분만 다시 실행하면 됩니다.)
--
-- 어떻게 지켜지나요?
--   · 비밀번호는 Supabase 안에 '암호화된 모양'으로만 저장되고, 홈페이지 코드에는 어디에도 없습니다.
--   · 관리자 페이지는 모든 요청마다 비밀번호를 함께 보내고, 아래 함수들이 Supabase 안에서 맞는지 확인합니다.
--   · 15분 동안 비밀번호가 10번 틀리면 15분 동안 잠깁니다. (마구 넣어 보는 것을 막기 위해)
--   · 신청서 표(jinseong_requests)는 여전히 홈페이지에서 직접 읽을 수 없습니다.

create extension if not exists pgcrypto with schema extensions;

-- ─────────────────────────────────────────────
-- 1. 관리자 비밀번호 (한 줄만 저장)
-- ─────────────────────────────────────────────
create table if not exists public.jinseong_admin (
  id          int primary key default 1 check (id = 1),
  pass_hash   text not null,
  updated_at  timestamptz not null default now()
);
alter table public.jinseong_admin enable row level security;
revoke all on public.jinseong_admin from anon, authenticated;

insert into public.jinseong_admin (id, pass_hash)
values (1, extensions.crypt('여기에-관리자-비밀번호', extensions.gen_salt('bf')))
on conflict (id) do update set pass_hash = excluded.pass_hash, updated_at = now();

-- 틀린 기록 (잠금용)
create table if not exists public.jinseong_admin_fail (at timestamptz not null default now());
alter table public.jinseong_admin_fail enable row level security;
revoke all on public.jinseong_admin_fail from anon, authenticated;

-- ─────────────────────────────────────────────
-- 2. 소식 글 표 (공지 · 행사 · 사찰 소식)
--    누구나 읽을 수 있고, 쓰기·고치기·지우기는 관리자 함수로만 됩니다.
-- ─────────────────────────────────────────────
create table if not exists public.jinseong_posts (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  cat         text not null check (cat in ('notice', 'event', 'news')),    -- 공지 / 행사 / 사찰 소식
  title       text not null check (char_length(title) between 1 and 100),
  post_date   date not null default current_date,                         -- 게시판에 보이는 날짜
  body        text[] not null default '{}' check (pg_column_size(body) < 20000),  -- 문단들
  pinned      boolean not null default false                              -- 맨 위 고정
);
comment on table public.jinseong_posts is '진성사 소식 글 (관리자 페이지에서 씀)';

alter table public.jinseong_posts enable row level security;
drop policy if exists "anyone can read posts" on public.jinseong_posts;
create policy "anyone can read posts" on public.jinseong_posts for select to anon, authenticated using (true);
revoke all on public.jinseong_posts from anon, authenticated;
grant select on public.jinseong_posts to anon, authenticated;

-- 처음 한 번: 지금 홈페이지(js/posts.js)에 있는 글을 옮겨 담기 (표가 비어 있을 때만)
insert into public.jinseong_posts (cat, title, post_date, body, pinned)
select * from (values
  ('notice', '종무소 운영 시간 변경 안내', date '2026-09-01', array['9월부터 종무소 운영 시간이 오전 9시부터 오후 5시까지로 바뀝니다. 점심시간(12시~1시)에는 기도 접수가 어렵습니다.']::text[], false),
  ('notice', '매월 초하루·보름 정기 법회 안내 및 동참 안내', date '2026-09-25', array['매월 음력 초하루(1일)와 보름(15일) 오전 10시, 대웅전에서 정기 법회를 올립니다. 처음 오신 분도 누구나 함께하실 수 있습니다.', '달마다 바뀌는 날짜는 [법회·행사 › 이달의 일정](events.html#month)에서 확인해 주세요.']::text[], false),
  ('notice', '2027년도 템플스테이 상반기 예약 일정 안내', date '2026-10-05', array['2027년 1월부터 6월까지의 템플스테이 예약을 11월 1일부터 받습니다. 겨울(1~2월)에는 체험형 프로그램을 주말에만 운영합니다.', '자세한 내용은 [산사 체험](stay.html) 페이지를 확인해 주세요.']::text[], false),
  ('event', '본각산 산사 음악회에 함께해 주셔서 감사합니다', date '2026-10-19', array['단풍이 물든 앞마당에서 열린 제5회 산사 음악회에 300여 분이 함께해 주셨습니다. 가야금 병창과 첼로 연주가 본각산의 가을밤을 채웠습니다.']::text[], false),
  ('news', '3D 가상 사찰 서비스를 준비하고 있습니다', date '2026-11-02', array['산에 오르기 어려운 분들도 진성사를 만날 수 있도록 휴대폰으로 걸어 다니는 3D 가상 사찰을 준비하고 있습니다. 일주문에서 대웅전까지 걷고, 소원 연등을 달 수 있게 만들 예정입니다.']::text[], false),
  ('news', '본각산 산불 예방 및 겨울철 화재 안전 점검 실시', date '2026-11-08', array['겨울철 산불 조심 기간을 맞아 소방서와 함께 전각의 소화 설비와 전기 시설을 점검했습니다.', '산에서는 흡연과 불 피우기가 금지되어 있습니다. 촛불과 향은 법당 안 정해진 자리에서만 켜 주세요.']::text[], false),
  ('event', '김장 나눔 행사를 원만히 회향했습니다', date '2026-11-14', array['신도 60여 분이 함께 배추 800포기를 담가, 아랫마을 어르신 120가구에 나누었습니다. 추운 날씨에도 함께해 주신 모든 분께 감사드립니다.']::text[], false),
  ('news', '대웅전 단청 보수 불사를 회향했습니다', date '2026-11-20', array['지난 5월부터 이어진 대웅전 단청 보수 불사를 무사히 마쳤습니다. 빛이 바랜 처마 아래 단청을 전통 안료로 다시 칠해, 1664년 중창 당시의 색을 되살렸습니다.', '불사에 정성을 보태 주신 모든 분께 감사드립니다.']::text[], false),
  ('news', '진성사 겨울 어린이·청소년 템플스테이 참가자 모집', date '2026-11-26', array['겨울방학을 맞아 초등학생과 중·고등학생을 위한 1박 2일 템플스테이를 엽니다. 예불과 발우공양, 연등 만들기, 숲길 명상을 함께합니다.', '일정: 2027년 1월 9일(토) ~ 10일(일) · 모집 인원 30명 (선착순) · 자세한 내용은 [산사 체험](stay.html#program)에서 볼 수 있습니다.']::text[], false),
  ('notice', '겨울철 산길 결빙 구간 안전 안내', date '2026-12-01', array['계곡길 중간 다리 앞 약 200m 구간이 아침저녁으로 얼 수 있습니다. 미끄럼 방지 매트를 깔아 두었지만, 아이젠이나 등산화를 신고 오시기를 권합니다.', '눈이 많이 온 날은 안전을 위해 산문 개방 시간을 늦출 수 있습니다.']::text[], false),
  ('notice', '동지 팥죽 나눔 봉사자를 모십니다', date '2026-12-05', array['12월 22일 동지를 맞아 팥죽을 쑤어 방문객과 아랫마을에 나눕니다. 전날(21일) 오후 팥 씻기와 새알심 빚기, 당일 배식을 함께해 주실 봉사자 20분을 모십니다.', '신청: 종무소 방문 또는 전화 (12월 18일까지)']::text[], true),
  ('event', '2026 제야의 종 타종 안내', date '2026-12-08', array['12월 31일 밤 11시 30분부터 범종각에서 제야의 종을 108번 울립니다. 타종에 참여하실 분은 당일 오후 9시까지 종무소에서 번호표를 받아 주세요.', '밤 산길이 어두우니 손전등을 꼭 챙기시고, 주차장에서 일주문까지 봉사자들이 길을 안내합니다.']::text[], false),
  ('notice', '2027년 신년 해맞이 및 발원 기도 안내', date '2026-12-12', array['2027년 1월 1일 새벽 6시 30분, 대웅전 앞마당에서 새해 첫 해를 맞으며 발원 기도를 올립니다. 기도를 마친 뒤에는 떡국 공양을 함께 나눕니다.', '새해 발원문은 12월 31일까지 종무소에서 받습니다. 새벽 산길이 어둡고 미끄러우니 손전등과 등산화를 꼭 챙겨 주세요.']::text[], false),
  ('event', '지장재일 기도 안내 (12월 26일)', date '2026-12-12', array['음력 18일 지장재일을 맞아 12월 26일(토) 오전 10시 대웅전에서 지장 기도를 올립니다. 먼저 가신 가족과 인연 있는 영가의 왕생극락을 함께 발원합니다.', '위패 접수는 12월 24일까지 종무소에서 받습니다.']::text[], false),
  ('news', '천일기도 100일 회향 법회를 봉행했습니다', date '2026-12-14', array['9월에 입재한 천일기도가 12월 14일로 100일째를 맞아 대웅전에서 회향 법회를 올렸습니다. 함께 정진해 주신 모든 분께 감사드립니다.', '천일기도는 계속 이어지며, 중간에 동참하시는 분도 종무소에서 접수하실 수 있습니다.']::text[], false)
) as v(cat, title, post_date, body, pinned)
where not exists (select 1 from public.jinseong_posts);

-- ─────────────────────────────────────────────
-- 3. 비밀번호 확인 (안에서만 쓰는 함수, 홈페이지에서 직접 부를 수 없음)
-- ─────────────────────────────────────────────
create or replace function public.jinseong_admin_ok(p_key text)
returns boolean
language plpgsql
volatile
security definer
set search_path = public, extensions
as $$
declare ok boolean;
begin
  delete from jinseong_admin_fail where at < now() - interval '1 day';
  if (select count(*) from jinseong_admin_fail where at > now() - interval '15 minutes') >= 10 then
    raise exception '비밀번호를 여러 번 틀려 잠겼습니다. 15분 뒤 다시 해 주세요.' using errcode = 'P0001', hint = 'locked';
  end if;
  select char_length(coalesce(p_key, '')) between 8 and 100
     and p_key <> '여기에-관리자-비밀번호'
     and a.pass_hash = crypt(p_key, a.pass_hash)
    into ok
    from jinseong_admin a where a.id = 1;
  ok := coalesce(ok, false);
  if not ok then insert into jinseong_admin_fail default values; end if;
  return ok;
end $$;
revoke all on function public.jinseong_admin_ok(text) from public, anon, authenticated;

-- 아래 함수들은 모두 {"ok": true/false, ...} 모양으로 답합니다.
-- (비밀번호가 틀려도 오류를 내지 않아야 '틀린 기록'이 지워지지 않고 남습니다.)

-- 4. 들어가기: 비밀번호 확인 + 새로 들어온 신청 수
create or replace function public.jinseong_admin_login(p_key text)
returns jsonb
language plpgsql volatile security definer set search_path = public
as $$
begin
  if not jinseong_admin_ok(p_key) then return jsonb_build_object('ok', false); end if;
  return jsonb_build_object('ok', true, 'new', (select count(*) from jinseong_requests where status = '접수'));
end $$;

-- 5. 신청서 목록 (최근 것부터 최대 2000건, 메모·사는 곳까지 모두)
create or replace function public.jinseong_admin_requests(p_key text)
returns jsonb
language plpgsql volatile security definer set search_path = public
as $$
begin
  if not jinseong_admin_ok(p_key) then return jsonb_build_object('ok', false); end if;
  return jsonb_build_object('ok', true, 'rows', coalesce((
    select jsonb_agg(to_jsonb(r) order by r.created_at desc)
    from (select * from jinseong_requests order by created_at desc limit 2000) r), '[]'::jsonb));
end $$;

-- 6. 신청서 상태·메모 바꾸기
create or replace function public.jinseong_admin_update_request(p_key text, p_id bigint, p_status text, p_memo text)
returns jsonb
language plpgsql volatile security definer set search_path = public
as $$
begin
  if not jinseong_admin_ok(p_key) then return jsonb_build_object('ok', false); end if;
  update jinseong_requests
     set status = p_status,
         staff_memo = nullif(left(btrim(coalesce(p_memo, '')), 1000), '')
   where id = p_id;
  return jsonb_build_object('ok', found);
end $$;

-- 7. 소식 글 쓰기·고치기 (p_id 가 비어 있으면 새 글)
create or replace function public.jinseong_admin_save_post(p_key text, p_id bigint, p_cat text, p_title text, p_date date, p_body text[], p_pinned boolean)
returns jsonb
language plpgsql volatile security definer set search_path = public
as $$
declare new_id bigint;
begin
  if not jinseong_admin_ok(p_key) then return jsonb_build_object('ok', false); end if;
  if p_id is null then
    insert into jinseong_posts (cat, title, post_date, body, pinned)
    values (p_cat, btrim(p_title), coalesce(p_date, current_date), coalesce(p_body, '{}'), coalesce(p_pinned, false))
    returning id into new_id;
  else
    update jinseong_posts
       set cat = p_cat, title = btrim(p_title), post_date = coalesce(p_date, post_date),
           body = coalesce(p_body, '{}'), pinned = coalesce(p_pinned, false)
     where id = p_id
    returning id into new_id;
  end if;
  return jsonb_build_object('ok', new_id is not null, 'id', new_id);
end $$;

-- 8. 소식 글 지우기
create or replace function public.jinseong_admin_delete_post(p_key text, p_id bigint)
returns jsonb
language plpgsql volatile security definer set search_path = public
as $$
begin
  if not jinseong_admin_ok(p_key) then return jsonb_build_object('ok', false); end if;
  delete from jinseong_posts where id = p_id;
  return jsonb_build_object('ok', found);
end $$;

-- 9. 비밀번호 바꾸기 (새 비밀번호 8자 이상)
create or replace function public.jinseong_admin_change_pass(p_key text, p_new text)
returns jsonb
language plpgsql volatile security definer set search_path = public, extensions
as $$
begin
  if not jinseong_admin_ok(p_key) then return jsonb_build_object('ok', false); end if;
  if char_length(coalesce(p_new, '')) not between 8 and 100 then
    return jsonb_build_object('ok', true, 'changed', false);
  end if;
  update jinseong_admin set pass_hash = crypt(p_new, gen_salt('bf')), updated_at = now() where id = 1;
  return jsonb_build_object('ok', true, 'changed', true);
end $$;

-- 홈페이지에서 부를 수 있는 함수는 위 4~9번뿐 (비밀번호가 맞아야 일을 함)
revoke all on function public.jinseong_admin_login(text) from public;
revoke all on function public.jinseong_admin_requests(text) from public;
revoke all on function public.jinseong_admin_update_request(text, bigint, text, text) from public;
revoke all on function public.jinseong_admin_save_post(text, bigint, text, text, date, text[], boolean) from public;
revoke all on function public.jinseong_admin_delete_post(text, bigint) from public;
revoke all on function public.jinseong_admin_change_pass(text, text) from public;
grant execute on function public.jinseong_admin_login(text) to anon, authenticated;
grant execute on function public.jinseong_admin_requests(text) to anon, authenticated;
grant execute on function public.jinseong_admin_update_request(text, bigint, text, text) to anon, authenticated;
grant execute on function public.jinseong_admin_save_post(text, bigint, text, text, date, text[], boolean) to anon, authenticated;
grant execute on function public.jinseong_admin_delete_post(text, bigint) to anon, authenticated;
grant execute on function public.jinseong_admin_change_pass(text, text) to anon, authenticated;
