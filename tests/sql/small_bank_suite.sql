-- A bank smaller than a tournament. Three rounds of five questions is fifteen, and a new
-- exam may start with a dozen questions: the tournament has to repeat them, not stall.
-- Runs against the starter exam's setup.sql (12 questions, exams of 10).
\set ON_ERROR_STOP on
\pset pager off

create or replace function test_assert(cond boolean, what text) returns void
language plpgsql as $$
begin
  if cond then raise notice 'PASS  %', what;
  else raise exception 'FAIL  %', what; end if;
end $$;

create or replace function as_user(u uuid) returns void
language plpgsql as $$ begin perform set_config('test.uid', u::text, false); end $$;

create or replace function set_chips(u uuid, n bigint) returns void
language plpgsql as $$
begin
  insert into public.wallets (user_id, chips) values (u, n)
    on conflict (user_id) do update set chips = n;
end $$;

-- self-contained: create the players this suite plays as
insert into auth.users (id, email) values
  ('11111111-1111-4111-8111-111111111111','a@test'),
  ('22222222-2222-4222-8222-222222222222','b@test')
on conflict (id) do nothing;
insert into public.profiles (id, username) values
  ('11111111-1111-4111-8111-111111111111','alice'),
  ('22222222-2222-4222-8222-222222222222','bob')
on conflict (id) do update set username = excluded.username;

create or replace function sb_bots_wrong(tid uuid) returns void language plpgsql as $$
begin
  update public.tournaments set m_bot = (select jsonb_agg(jsonb_build_object('ok', false, 't', 30))
                                           from generate_series(1, 8)) where id = tid;
end $$;
create or replace function sb_answer_right(tid uuid) returns jsonb language plpgsql as $$
declare q int;
begin
  select m_q[jsonb_array_length(m_log) + 1] into q from public.tournaments where id = tid;
  return public.tourney_answer(tid, public.duel_answers(q));
end $$;

do $$
declare
  A uuid := '11111111-1111-4111-8111-111111111111';
  r jsonb; tid uuid; k int; j int; n int; t public.tournaments;
begin
  delete from public.tournaments;
  perform set_chips(A, 1000);
  perform as_user(A);
  n := (select count(*) from jsonb_object_keys((select ans from public.answer_key where id = 1)));
  perform test_assert(n = 12, 'the starter bank has 12 questions (it has ' || n || ')');
  perform test_assert(public.duel_exam_len() = 10, 'exams of 10, from exam.json');
  perform test_assert(public.duel_exam_count() = 2, 'so two exams');

  r := public.tourney_start(10, 2); tid := (r->'t'->>'id')::uuid;
  perform test_assert((r->>'ok')::boolean, 'a tournament starts on exam 2, which has only two questions');
  for k in 1..3 loop
    perform sb_bots_wrong(tid);
    for j in 1..5 loop
      r := sb_answer_right(tid);
      perform test_assert((r->>'ok')::boolean, 'round ' || k || ', question ' || j || ' is answered');
    end loop;
    if k < 3 then r := public.tourney_next(tid); end if;
  end loop;
  perform test_assert((r->'t'->>'status') = 'won', 'fifteen questions from a bank of twelve: the tournament finishes, and is won');
  select * into t from public.tournaments where id = tid;
  perform test_assert(array_length(t.used, 1) >= 15, 'questions came round again once the bank ran out');
  perform test_assert((select chips from public.wallets where user_id = A) = 1070, 'and the pot is paid');
  delete from public.tournaments;
  raise notice 'SMALL BANK CHECKS PASSED';
end $$;
