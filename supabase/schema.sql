-- Morrow 학습 기록 동기화 테이블
-- Supabase 대시보드 → SQL Editor 에 이 파일 전체를 한 번 붙여넣고 Run 하면 끝이에요.
-- (다시 실행해도 안전하게 만들었습니다.)

create table if not exists public.user_learning_state (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  state      jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

comment on table public.user_learning_state is 'Morrow 앱의 계정별 학습 상태(JSON)';

alter table public.user_learning_state enable row level security;

-- 로그인한 사용자가 자기 행만 읽고/만들고/고칠 수 있게 한다.
-- (업서트는 insert + update 를 모두 쓰므로 두 정책이 필요하다.)
drop policy if exists "morrow state select own" on public.user_learning_state;
create policy "morrow state select own"
  on public.user_learning_state
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "morrow state insert own" on public.user_learning_state;
create policy "morrow state insert own"
  on public.user_learning_state
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "morrow state update own" on public.user_learning_state;
create policy "morrow state update own"
  on public.user_learning_state
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

grant select, insert, update on public.user_learning_state to authenticated;

-- 확인용: 아래 두 줄은 실행하지 않아도 됩니다.
-- select * from public.user_learning_state;
-- select tablename, policyname from pg_policies where tablename = 'user_learning_state';
