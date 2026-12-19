-- ============================================================================
--  Neon Grid — Question Duel + roulette fix
--  Run after supabase_casino_v2.sql. Safe to re-run.
--
--  Two players, the same questions, chips on the line. Whoever answers wrong while the
--  other answers right hands over the pot. The server has to hold the answer key for that
--  to mean anything - otherwise each client simply claims it was right.
-- ============================================================================

-- ---------------------------------------------------------------- roulette fix
-- The old settle only touched rounds that had unpaid bets, so a round nobody bet on was
-- never written down and the wheel appeared frozen between players. Materialise the round
-- that just finished whenever anyone looks at the table.
create or replace function public.roulette_mark(round bigint)
returns void
language plpgsql security definer set search_path = public
as $$
declare p int;
begin
  if exists (select 1 from public.roulette_rounds where id = round) then return; end if;
  p := public.roulette_pocket(round);
  insert into public.roulette_rounds (id, pocket, colour, resolved_at)
       values (round, p, public.roulette_colour(p), now())
  on conflict (id) do nothing;
end $$;
revoke all on function public.roulette_mark(bigint) from public, anon, authenticated;

-- ---------------------------------------------------------------- answer key
-- One row, no policies: only the security-definer functions below can read it. If clients
-- could select from this table the duel would be a typing race with the answers on screen.
create table if not exists public.answer_key (
  id  int primary key,
  ans jsonb not null
);
alter table public.answer_key enable row level security;

-- (the answer key is written by the last part of setup.sql, from the exam's bank)

-- ---------------------------------------------------------------- duels
create table if not exists public.duels (
  id         uuid primary key default gen_random_uuid(),
  stake      bigint not null check (stake > 0),
  a          uuid not null references auth.users (id) on delete cascade,
  b          uuid references auth.users (id) on delete cascade,
  a_name     text,
  b_name     text,
  status     text not null default 'waiting',      -- waiting | active | done
  q_ids      int[] not null default '{}',
  turn       int not null default 0,
  a_pick     text[], b_pick text[],
  a_ok       boolean, b_ok boolean,
  a_score    int not null default 0,
  b_score    int not null default 0,
  winner     uuid,
  reason     text,
  turn_start timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists duels_status_idx on public.duels (status, stake);
alter table public.duels enable row level security;

-- you can read a duel you are in, or one that is waiting for an opponent
drop policy if exists "read own duels" on public.duels;
create policy "read own duels" on public.duels
  for select using (auth.uid() = a or auth.uid() = b or status = 'waiting');

-- ---------------------------------------------------------------- helpers
-- How long each question is open. Scenario questions run to a hundred words plus four
-- long options, so 30 seconds was not enough time to read one, let alone think.
create or replace function public.duel_seconds() returns int
language sql immutable as $$ select 75; $$;
create or replace function public.duel_answers(qid int)
returns text[]
language plpgsql security definer set search_path = public
as $$
declare j jsonb;
begin
  select ans -> qid::text into j from public.answer_key where id = 1;
  if j is null then return null; end if;
  return array(select jsonb_array_elements_text(j));
end $$;
revoke all on function public.duel_answers(int) from public, anon, authenticated;

-- what the caller is allowed to see: never the opponent's pick before you have answered
create or replace function public.duel_view(d public.duels)
returns jsonb
language plpgsql stable set search_path = public
as $$
declare me uuid := auth.uid(); iam_a boolean; mine text[]; theirs text[]; answered boolean;
begin
  iam_a := (d.a = me);
  mine   := case when iam_a then d.a_pick else d.b_pick end;
  theirs := case when iam_a then d.b_pick else d.a_pick end;
  answered := mine is not null;
  return jsonb_build_object(
    'id', d.id, 'status', d.status, 'stake', d.stake, 'turn', d.turn,
    'question', case when d.status = 'active' then d.q_ids[d.turn + 1] else null end,
    'you',      jsonb_build_object('name', case when iam_a then d.a_name else d.b_name end,
                                   'score', case when iam_a then d.a_score else d.b_score end,
                                   'answered', answered),
    'them',     jsonb_build_object('name', case when iam_a then d.b_name else d.a_name end,
                                   'score', case when iam_a then d.b_score else d.a_score end,
                                   -- only that they answered, never what they chose
                                   'answered', theirs is not null),
    'secondsTotal', public.duel_seconds(),
    'secondsLeft', case when d.status = 'active' and d.turn_start is not null
                        then greatest(0, public.duel_seconds()
                                          - round(extract(epoch from (now() - d.turn_start))))::int
                        else null end,
    'winner', d.winner, 'reason', d.reason,
    'youWon', (d.winner is not null and d.winner = me));
end $$;

-- ---------------------------------------------------------------- queue
create or replace function public.duel_find(stake bigint)
returns jsonb
language plpgsql security definer set search_path = public
as $$
declare w public.wallets; d public.duels; nm text; ids int[];
begin
  w := public.wallet_row();
  if duel_find.stake <= 0 then raise exception 'stake must be positive'; end if;
  if w.chips < duel_find.stake then
    return jsonb_build_object('ok', false, 'reason', 'not enough chips', 'chips', w.chips);
  end if;

  -- already in something? hand it back rather than starting a second one
  select * into d from public.duels
   where (a = auth.uid() or b = auth.uid()) and status in ('waiting','active')
   order by created_at desc limit 1;
  if d.id is not null then
    return jsonb_build_object('ok', true, 'duel', public.duel_view(d), 'chips', w.chips);
  end if;

  select username into nm from public.profiles where id = auth.uid();
  nm := coalesce(nm, 'player');

  -- take a seat at someone else's table if one is open at this stake.
  -- the column and the parameter are both called "stake", so both sides are qualified:
  -- dd.stake is the row, duel_find.stake is the argument.
  select * into d from public.duels dd
   where dd.status = 'waiting' and dd.stake = duel_find.stake and dd.a <> auth.uid()
   order by dd.created_at limit 1
   for update skip locked;

  if d.id is not null then
    -- a set-returning function in the select list combined with order by/limit behaves
    -- unpredictably; expand the keys first, then sample from them
    select array_agg(k) into ids from (
      select key::int as k
        from jsonb_object_keys((select ans from public.answer_key where id = 1)) as key
       order by random()
       limit 5
    ) s;
    update public.duels
       set b = auth.uid(), b_name = nm, status = 'active', q_ids = ids,
           turn = 0, turn_start = now(), updated_at = now()
     where id = d.id returning * into d;
    update public.wallets set chips = chips - duel_find.stake, updated_at = now()
     where user_id = auth.uid();
  else
    insert into public.duels (stake, a, a_name, status)
         values (duel_find.stake, auth.uid(), nm, 'waiting') returning * into d;
    update public.wallets set chips = chips - duel_find.stake, updated_at = now()
     where user_id = auth.uid();
  end if;

  select * into w from public.wallets where user_id = auth.uid();
  return jsonb_build_object('ok', true, 'duel', public.duel_view(d), 'chips', w.chips);
end $$;

-- ---------------------------------------------------------------- play
create or replace function public.duel_state(duel uuid)
returns jsonb
language plpgsql security definer set search_path = public
as $$
declare d public.duels; w public.wallets;
begin
  w := public.wallet_row();
  select * into d from public.duels where id = duel and (a = auth.uid() or b = auth.uid());
  if d.id is null then return jsonb_build_object('ok', false, 'reason', 'no such duel'); end if;

  -- a player who walks away forfeits once the clock runs out
  if d.status = 'active' and d.turn_start is not null
     and now() - d.turn_start > (public.duel_seconds() || ' seconds')::interval then
    if d.a_pick is null and d.b_pick is not null then
      d := public.duel_finish(d, d.b, 'opponent ran out of time');
    elsif d.b_pick is null and d.a_pick is not null then
      d := public.duel_finish(d, d.a, 'opponent ran out of time');
    elsif d.a_pick is null and d.b_pick is null then
      d := public.duel_next(d);                      -- neither answered: move on
    end if;
  end if;

  select * into w from public.wallets where user_id = auth.uid();
  return jsonb_build_object('ok', true, 'duel', public.duel_view(d), 'chips', w.chips);
end $$;

create or replace function public.duel_finish(d public.duels, win uuid, why text)
returns public.duels
language plpgsql security definer set search_path = public
as $$
declare cur public.duels;
begin
  -- Both players poll duel_state, so two calls can decide the same duel is over at the same
  -- moment. Without taking the row first, each would pay the pot out and the pair would walk
  -- away with more chips than they staked.
  select * into cur from public.duels where id = d.id for update;
  if cur.id is null then return d; end if;
  if cur.status = 'done' then return cur; end if;
  d := cur;

  if win is not null then
    update public.wallets set chips = chips + d.stake * 2,
           lifetime_won = lifetime_won + d.stake, updated_at = now()
     where user_id = win;
    update public.wallets set lifetime_lost = lifetime_lost + d.stake, updated_at = now()
     where user_id = case when win = d.a then d.b else d.a end;
  else                                                -- draw: both stakes returned
    update public.wallets set chips = chips + d.stake where user_id in (d.a, d.b);
  end if;
  update public.duels set status = 'done', winner = win, reason = why, updated_at = now()
   where id = d.id and status <> 'done' returning * into d;
  insert into public.casino_log (user_id, game, bet, delta, detail)
       values (d.a, 'duel', d.stake,
               case when win = d.a then d.stake when win is null then 0 else -d.stake end,
               jsonb_build_object('reason', why));
  return d;
end $$;
revoke all on function public.duel_finish(public.duels, uuid, text) from public, anon, authenticated;

create or replace function public.duel_next(d public.duels)
returns public.duels
language plpgsql security definer set search_path = public
as $$
begin
  if d.turn + 1 >= array_length(d.q_ids, 1) then
    if    d.a_score > d.b_score then return public.duel_finish(d, d.a, 'higher score');
    elsif d.b_score > d.a_score then return public.duel_finish(d, d.b, 'higher score');
    else  return public.duel_finish(d, null, 'draw');
    end if;
  end if;
  update public.duels
     set turn = turn + 1, a_pick = null, b_pick = null, a_ok = null, b_ok = null,
         turn_start = now(), updated_at = now()
   where id = d.id returning * into d;
  return d;
end $$;
revoke all on function public.duel_next(public.duels) from public, anon, authenticated;

create or replace function public.duel_answer(duel uuid, picks text[])
returns jsonb
language plpgsql security definer set search_path = public
as $$
declare d public.duels; correct text[]; ok boolean; iam_a boolean; w public.wallets;
begin
  select * into d from public.duels where id = duel and (a = auth.uid() or b = auth.uid());
  if d.id is null or d.status <> 'active' then
    return jsonb_build_object('ok', false, 'reason', 'not in an active duel');
  end if;
  iam_a := (d.a = auth.uid());
  if (iam_a and d.a_pick is not null) or (not iam_a and d.b_pick is not null) then
    return jsonb_build_object('ok', true, 'duel', public.duel_view(d));   -- already answered
  end if;

  correct := public.duel_answers(d.q_ids[d.turn + 1]);
  ok := correct is not null
        and array_length(picks, 1) = array_length(correct, 1)
        and picks @> correct and correct @> picks;

  if iam_a then
    update public.duels set a_pick = picks, a_ok = ok,
           a_score = a_score + (case when ok then 1 else 0 end), updated_at = now()
     where id = d.id returning * into d;
  else
    update public.duels set b_pick = picks, b_ok = ok,
           b_score = b_score + (case when ok then 1 else 0 end), updated_at = now()
     where id = d.id returning * into d;
  end if;

  -- both in: one right and one wrong ends it there, which is the whole point of the mode
  if d.a_pick is not null and d.b_pick is not null then
    if d.a_ok and not d.b_ok then
      d := public.duel_finish(d, d.a, 'opponent answered wrong');
    elsif d.b_ok and not d.a_ok then
      d := public.duel_finish(d, d.b, 'opponent answered wrong');
    else
      d := public.duel_next(d);
    end if;
  end if;

  select * into w from public.wallets where user_id = auth.uid();
  return jsonb_build_object('ok', true, 'duel', public.duel_view(d), 'chips', w.chips);
end $$;

create or replace function public.duel_leave(duel uuid)
returns jsonb
language plpgsql security definer set search_path = public
as $$
declare d public.duels;
begin
  select * into d from public.duels where id = duel and (a = auth.uid() or b = auth.uid());
  if d.id is null then return jsonb_build_object('ok', false); end if;
  if d.status = 'waiting' then                        -- nobody joined: refund and drop it
    update public.wallets set chips = chips + d.stake where user_id = d.a;
    delete from public.duels where id = d.id;
  elsif d.status = 'active' then                      -- walking out of a live duel concedes
    perform public.duel_finish(d, case when d.a = auth.uid() then d.b else d.a end, 'opponent left');
  end if;
  return jsonb_build_object('ok', true);
end $$;

-- ---------------------------------------------------------------- retention
create or replace function public.casino_sweep()
returns void
language plpgsql security definer set search_path = public
as $$
begin
  delete from public.roulette_bets   where created_at < now() - interval '2 hours';
  delete from public.roulette_rounds where created_at < now() - interval '2 hours';
  delete from public.casino_log      where created_at < now() - interval '7 days';
  delete from public.bj_hands        where state = 'done' and updated_at < now() - interval '1 day';
  delete from public.duels           where status = 'done'    and updated_at < now() - interval '1 day';
  delete from public.duels           where status = 'waiting' and created_at < now() - interval '10 minutes';
  delete from public.duels           where status = 'active'  and updated_at < now() - interval '1 hour';
end $$;

-- ---------------------------------------------------------------- permissions
do $$
declare f text;
begin
  foreach f in array array['duel_find(bigint)','duel_state(uuid)','duel_answer(uuid,text[])',
                           'duel_leave(uuid)','duel_seconds()']
  loop
    execute format('revoke all on function public.%s from public, anon;', f);
    execute format('grant execute on function public.%s to authenticated;', f);
  end loop;
end $$;

notify pgrst, 'reload schema';

-- ---------------------------------------------------------------- verify
-- expect: 1 key row, 1201 questions in it, and the duel functions present
select (select count(*) from public.answer_key) as key_rows,
       (select count(*) from jsonb_object_keys((select ans from public.answer_key where id = 1))) as questions,
       (select count(*) from pg_proc where proname in
          ('duel_find','duel_state','duel_answer','duel_leave')) as duel_functions;
