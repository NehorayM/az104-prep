-- ============================================================================
--  Azureforge — the whole backend, in one file
--  Supabase dashboard -> SQL Editor -> New query -> paste all of this -> Run.
--
--  Safe to run again: every statement is guarded. Run it again whenever the question bank
--  changes, so duels and tournaments mark answers against the current bank.
--  Written by build.py from supabase/src/ — edit those, not this.
--
--  Every table below has row-level security on. That is what makes it safe to put the
--  PUBLISHABLE key in the page. Never put the SECRET key (sb_secret_...) anywhere public.
-- ============================================================================


-- ############################################################ 01_setup.sql

-- Neon Grid — Supabase setup
-- Run this once in your project's SQL editor (Supabase dashboard → SQL Editor → New query).
--
-- Passwords are never stored here. Supabase Auth owns them in auth.users, hashed with
-- bcrypt, along with sessions and password resets. This table only holds game progress.
--
-- The anon key shipped in the page is a PUBLISHABLE key: it identifies the project, not a
-- user. Everything below depends on row-level security to keep one player out of another
-- player's row, so do not skip the policies.

-- ---------------------------------------------------------------- progress table
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  profile     jsonb       not null default '{}'::jsonb,   -- the P object (xp, coins, seen, badges…)
  course      jsonb,                                      -- an in-flight Subject Course, or null
  updated_at  timestamptz not null default now(),
  created_at  timestamptz not null default now()
);

comment on table public.profiles is 'Per-user Neon Grid progress. One row per auth user.';

-- ---------------------------------------------------------------- display name
-- Added after the first release, so this whole file is safe to run again on an existing
-- project: every statement below is guarded.
alter table public.profiles add column if not exists username text;

-- Case-insensitive uniqueness. The app never needs to read other people's rows to check
-- whether a name is free - it simply tries to save and handles the 23505 the index raises,
-- which keeps row-level security airtight while still preventing duplicates.
create unique index if not exists profiles_username_lower_key
  on public.profiles (lower(username));

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'profiles_username_shape') then
    alter table public.profiles
      add constraint profiles_username_shape
      check (username is null or username ~ '^[A-Za-z0-9_]{3,20}$');
  end if;
end
$$;

-- ---------------------------------------------------------------- row level security
-- Without this, the publishable key would let anyone read every row.
alter table public.profiles enable row level security;

drop policy if exists "read own profile"   on public.profiles;
drop policy if exists "insert own profile" on public.profiles;
drop policy if exists "update own profile" on public.profiles;
drop policy if exists "delete own profile" on public.profiles;

create policy "read own profile"   on public.profiles
  for select using (auth.uid() = id);

create policy "insert own profile" on public.profiles
  for insert with check (auth.uid() = id);

create policy "update own profile" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

create policy "delete own profile" on public.profiles
  for delete using (auth.uid() = id);

-- ---------------------------------------------------------------- housekeeping
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_touch_updated_at on public.profiles;
create trigger profiles_touch_updated_at
  before update on public.profiles
  for each row execute function public.touch_updated_at();

-- Give every new account an empty row so the client never has to special-case "first save".
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, profile)
  values (new.id, '{}'::jsonb)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------- verify
-- Expect four policies and rowsecurity = true.
-- select tablename, rowsecurity from pg_tables where tablename = 'profiles';
-- select policyname, cmd from pg_policies where tablename = 'profiles';


-- ############################################################ 02_casino.sql

-- ============================================================================
--  Neon Grid — Casino (server-authoritative)
--  Run once in: Supabase dashboard → SQL Editor → New query → Run
--  Safe to re-run.
--
--  The whole point of this file: the browser never decides an outcome. Every spin,
--  card and payout happens inside these functions, on the database, where the player
--  cannot reach. The chips table has NO client write policy at all - the only way a
--  balance changes is through a security-definer function below.
-- ============================================================================

-- ---------------------------------------------------------------- wallet
create table if not exists public.wallets (
  user_id        uuid primary key references auth.users (id) on delete cascade,
  chips          bigint      not null default 0 check (chips >= 0),
  last_grant_at  timestamptz,
  lifetime_won   bigint      not null default 0,
  lifetime_lost  bigint      not null default 0,
  updated_at     timestamptz not null default now()
);

alter table public.wallets enable row level security;

-- Read your own balance. Deliberately NO insert/update/delete policy: a client that
-- tries to write its own chips gets nothing, whatever it sends.
drop policy if exists "read own wallet" on public.wallets;
create policy "read own wallet" on public.wallets
  for select using (auth.uid() = user_id);

-- ---------------------------------------------------------------- blackjack hands
-- The shoe and the dealer's hole card live here and are never exposed: there is no
-- select policy, so only the functions below can see them.
create table if not exists public.bj_hands (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  bet         bigint      not null,
  deck        int[]       not null,       -- remaining cards, 1..52, server eyes only
  player      int[]       not null,
  dealer      int[]       not null,
  state       text        not null default 'active',   -- active | done
  outcome     text,
  updated_at  timestamptz not null default now()
);
alter table public.bj_hands enable row level security;   -- no policies at all = no client access

-- ---------------------------------------------------------------- house log
create table if not exists public.casino_log (
  id         bigserial primary key,
  user_id    uuid not null references auth.users (id) on delete cascade,
  game       text not null,
  bet        bigint not null,
  delta      bigint not null,
  detail     jsonb,
  created_at timestamptz not null default now()
);
alter table public.casino_log enable row level security;
drop policy if exists "read own log" on public.casino_log;
create policy "read own log" on public.casino_log
  for select using (auth.uid() = user_id);

-- ============================================================================
--  helpers
-- ============================================================================
create or replace function public.wallet_row()
returns public.wallets
language plpgsql security definer set search_path = public
as $$
declare w public.wallets;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  insert into public.wallets (user_id, chips, last_grant_at)
    values (auth.uid(), 0, null)
    on conflict (user_id) do nothing;
  select * into w from public.wallets where user_id = auth.uid();
  return w;
end $$;

-- Balance + whether today's free chips are available.
create or replace function public.casino_state()
returns jsonb
language plpgsql security definer set search_path = public
as $$
declare w public.wallets; ready boolean;
begin
  w := public.wallet_row();
  ready := (w.last_grant_at is null or now() - w.last_grant_at > interval '20 hours');
  return jsonb_build_object(
    'chips', w.chips,
    'grantReady', ready,
    'nextGrant', case when ready then null else w.last_grant_at + interval '20 hours' end,
    'won', w.lifetime_won, 'lost', w.lifetime_lost);
end $$;

-- Free daily chips, so an empty wallet is never a dead end.
create or replace function public.casino_grant()
returns jsonb
language plpgsql security definer set search_path = public
as $$
declare w public.wallets; amount bigint := 250;
begin
  w := public.wallet_row();
  if w.last_grant_at is not null and now() - w.last_grant_at <= interval '20 hours' then
    return jsonb_build_object('ok', false, 'reason', 'already claimed',
                              'nextGrant', w.last_grant_at + interval '20 hours', 'chips', w.chips);
  end if;
  update public.wallets
     set chips = chips + amount, last_grant_at = now(), updated_at = now()
   where user_id = auth.uid()
  returning * into w;
  insert into public.casino_log (user_id, game, bet, delta, detail)
       values (auth.uid(), 'grant', 0, amount, '{}'::jsonb);
  return jsonb_build_object('ok', true, 'granted', amount, 'chips', w.chips);
end $$;

-- ============================================================================
--  roulette - single zero, 37 pockets
--  red/black pay 1:1, green pays 35:1
-- ============================================================================
create or replace function public.casino_roulette(bet bigint, pick text)
returns jsonb
language plpgsql security definer set search_path = public
as $$
declare
  w public.wallets;
  pocket int;
  colour text;
  payout bigint := 0;
  won boolean := false;
  reds int[] := array[1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36];
begin
  w := public.wallet_row();
  if pick not in ('red','black','green') then raise exception 'bad pick'; end if;
  if bet <= 0 then raise exception 'bet must be positive'; end if;
  if w.chips < bet then
    return jsonb_build_object('ok', false, 'reason', 'not enough chips', 'chips', w.chips);
  end if;

  -- the spin happens here, on the server, after the bet is locked in
  pocket := floor(random() * 37)::int;                    -- 0..36
  colour := case when pocket = 0 then 'green'
                 when pocket = any(reds) then 'red' else 'black' end;

  if colour = pick then
    won := true;
    payout := case when pick = 'green' then bet * 35 else bet end;
  end if;

  update public.wallets
     set chips = chips + (case when won then payout else -bet end),
         lifetime_won  = lifetime_won  + (case when won then payout else 0 end),
         lifetime_lost = lifetime_lost + (case when won then 0 else bet end),
         updated_at = now()
   where user_id = auth.uid()
  returning * into w;

  insert into public.casino_log (user_id, game, bet, delta, detail)
       values (auth.uid(), 'roulette', bet,
               case when won then payout else -bet end,
               jsonb_build_object('pocket', pocket, 'colour', colour, 'pick', pick));

  return jsonb_build_object('ok', true, 'pocket', pocket, 'colour', colour,
                            'won', won, 'payout', payout, 'chips', w.chips);
end $$;

-- ============================================================================
--  blackjack - dealer stands on 17, blackjack pays 3:2
--  cards are 1..52; rank = ((c - 1) % 13) + 1, suit = (c - 1) / 13
-- ============================================================================
create or replace function public.bj_value(cards int[])
returns int language plpgsql immutable as $$
declare c int; r int; total int := 0; aces int := 0;
begin
  foreach c in array cards loop
    r := ((c - 1) % 13) + 1;
    if r = 1 then aces := aces + 1; total := total + 11;
    elsif r >= 10 then total := total + 10;
    else total := total + r; end if;
  end loop;
  while total > 21 and aces > 0 loop total := total - 10; aces := aces - 1; end loop;
  return total;
end $$;

create or replace function public.bj_public(h public.bj_hands, reveal boolean)
returns jsonb language plpgsql stable set search_path = public as $$
begin
  return jsonb_build_object(
    'state', h.state, 'bet', h.bet, 'outcome', h.outcome,
    'player', h.player, 'playerValue', public.bj_value(h.player),
    -- the hole card stays hidden until the hand is settled
    'dealer', case when reveal then h.dealer else h.dealer[1:1] end,
    'dealerValue', case when reveal then public.bj_value(h.dealer)
                        else public.bj_value(h.dealer[1:1]) end);
end $$;

create or replace function public.bj_start(bet bigint)
returns jsonb
language plpgsql security definer set search_path = public
as $$
declare w public.wallets; deck int[]; h public.bj_hands; pv int; dv int;
begin
  w := public.wallet_row();
  if bet <= 0 then raise exception 'bet must be positive'; end if;
  if w.chips < bet then
    return jsonb_build_object('ok', false, 'reason', 'not enough chips', 'chips', w.chips);
  end if;
  delete from public.bj_hands where user_id = auth.uid();

  select array_agg(c order by random()) into deck
    from generate_series(1, 52) c;                       -- shuffled, server side only

  update public.wallets set chips = chips - bet, updated_at = now()
   where user_id = auth.uid() returning * into w;        -- stake is taken up front

  insert into public.bj_hands (user_id, bet, deck, player, dealer)
       values (auth.uid(), bet, deck[5:52],
               array[deck[1], deck[3]], array[deck[2], deck[4]])
  returning * into h;

  pv := public.bj_value(h.player); dv := public.bj_value(h.dealer);
  if pv = 21 or dv = 21 then                             -- naturals settle immediately
    if pv = 21 and dv = 21 then
      update public.wallets set chips = chips + h.bet where user_id = auth.uid();
      h.outcome := 'push';
    elsif pv = 21 then
      update public.wallets set chips = chips + h.bet + (h.bet * 3 / 2),
             lifetime_won = lifetime_won + (h.bet * 3 / 2) where user_id = auth.uid();
      h.outcome := 'blackjack';
    else
      update public.wallets set lifetime_lost = lifetime_lost + h.bet where user_id = auth.uid();
      h.outcome := 'dealer blackjack';
    end if;
    update public.bj_hands set state = 'done', outcome = h.outcome where user_id = auth.uid()
    returning * into h;
    insert into public.casino_log (user_id, game, bet, delta, detail)
      values (auth.uid(), 'blackjack', h.bet,
              case h.outcome when 'blackjack' then (h.bet * 3 / 2) when 'push' then 0 else -h.bet end,
              jsonb_build_object('outcome', h.outcome));
  end if;

  select * into w from public.wallets where user_id = auth.uid();
  return public.bj_public(h, h.state = 'done') || jsonb_build_object('ok', true, 'chips', w.chips);
end $$;

create or replace function public.bj_hit()
returns jsonb
language plpgsql security definer set search_path = public
as $$
declare h public.bj_hands; w public.wallets;
begin
  select * into h from public.bj_hands where user_id = auth.uid();
  if h is null or h.state <> 'active' then raise exception 'no hand in play'; end if;

  h.player := h.player || h.deck[1];
  h.deck := h.deck[2:array_length(h.deck, 1)];

  if public.bj_value(h.player) > 21 then
    h.state := 'done'; h.outcome := 'bust';
    update public.wallets set lifetime_lost = lifetime_lost + h.bet, updated_at = now()
     where user_id = auth.uid();
    insert into public.casino_log (user_id, game, bet, delta, detail)
      values (auth.uid(), 'blackjack', h.bet, -h.bet, '{"outcome":"bust"}'::jsonb);
  end if;

  update public.bj_hands set player = h.player, deck = h.deck, state = h.state,
         outcome = h.outcome, updated_at = now()
   where user_id = auth.uid() returning * into h;

  select * into w from public.wallets where user_id = auth.uid();
  return public.bj_public(h, h.state = 'done') || jsonb_build_object('ok', true, 'chips', w.chips);
end $$;

create or replace function public.bj_stand()
returns jsonb
language plpgsql security definer set search_path = public
as $$
declare h public.bj_hands; w public.wallets; pv int; dv int; delta bigint := 0;
begin
  select * into h from public.bj_hands where user_id = auth.uid();
  if h is null or h.state <> 'active' then raise exception 'no hand in play'; end if;

  while public.bj_value(h.dealer) < 17 loop                -- dealer draws to 17
    h.dealer := h.dealer || h.deck[1];
    h.deck := h.deck[2:array_length(h.deck, 1)];
  end loop;

  pv := public.bj_value(h.player); dv := public.bj_value(h.dealer);
  if dv > 21 or pv > dv then
    h.outcome := case when dv > 21 then 'dealer bust' else 'win' end;
    delta := h.bet;
    update public.wallets set chips = chips + h.bet * 2, lifetime_won = lifetime_won + h.bet,
           updated_at = now() where user_id = auth.uid();
  elsif pv = dv then
    h.outcome := 'push';
    update public.wallets set chips = chips + h.bet, updated_at = now() where user_id = auth.uid();
  else
    h.outcome := 'lose'; delta := -h.bet;
    update public.wallets set lifetime_lost = lifetime_lost + h.bet, updated_at = now()
     where user_id = auth.uid();
  end if;

  update public.bj_hands set dealer = h.dealer, deck = h.deck, state = 'done',
         outcome = h.outcome, updated_at = now()
   where user_id = auth.uid() returning * into h;

  insert into public.casino_log (user_id, game, bet, delta, detail)
    values (auth.uid(), 'blackjack', h.bet, delta, jsonb_build_object('outcome', h.outcome));

  select * into w from public.wallets where user_id = auth.uid();
  return public.bj_public(h, true) || jsonb_build_object('ok', true, 'chips', w.chips);
end $$;

create or replace function public.bj_current()
returns jsonb
language plpgsql security definer set search_path = public
as $$
declare h public.bj_hands;
begin
  select * into h from public.bj_hands where user_id = auth.uid();
  if h is null then return jsonb_build_object('ok', true, 'state', 'none'); end if;
  return public.bj_public(h, h.state = 'done') || jsonb_build_object('ok', true);
end $$;

-- ============================================================================
--  cash out - chips become study coins
--  Only this direction exists. Study coins are written by the browser, so letting
--  them buy chips would let anyone mint chips and then take them off another player.
-- ============================================================================
create or replace function public.casino_cash_out(amount bigint)
returns jsonb
language plpgsql security definer set search_path = public
as $$
declare w public.wallets; coins bigint;
begin
  w := public.wallet_row();
  if amount <= 0 then raise exception 'amount must be positive'; end if;
  if w.chips < amount then
    return jsonb_build_object('ok', false, 'reason', 'not enough chips', 'chips', w.chips);
  end if;
  coins := amount / 5;                                    -- 5 chips = 1 study coin
  if coins <= 0 then
    return jsonb_build_object('ok', false, 'reason', 'need at least 5 chips', 'chips', w.chips);
  end if;
  update public.wallets set chips = chips - (coins * 5), updated_at = now()
   where user_id = auth.uid() returning * into w;
  insert into public.casino_log (user_id, game, bet, delta, detail)
    values (auth.uid(), 'cashout', 0, -(coins * 5), jsonb_build_object('coins', coins));
  return jsonb_build_object('ok', true, 'coins', coins, 'chips', w.chips);
end $$;

-- ============================================================================
--  permissions - only signed-in users, and only through these functions
-- ============================================================================
revoke all on function public.wallet_row() from public, anon;
do $$
declare f text;
begin
  foreach f in array array['casino_state()','casino_grant()','casino_roulette(bigint,text)',
                           'bj_start(bigint)','bj_hit()','bj_stand()','bj_current()',
                           'casino_cash_out(bigint)']
  loop
    execute format('revoke all on function public.%s from public, anon;', f);
    execute format('grant execute on function public.%s to authenticated;', f);
  end loop;
end $$;

notify pgrst, 'reload schema';

-- ============================================================================
--  verify - expect wallets/bj_hands/casino_log with rowsecurity = true,
--  and bj_hands with zero policies (nobody reads the shoe)
-- ============================================================================
select tablename, rowsecurity,
       (select count(*) from pg_policies p where p.tablename = t.tablename) as policies
  from pg_tables t
 where schemaname = 'public' and tablename in ('wallets','bj_hands','casino_log')
 order by tablename;


-- ############################################################ 03_casino_v2.sql

-- ============================================================================
--  Neon Grid — Casino v2
--   · shared roulette: one wheel for everyone, a new round every 25 seconds
--   · study coins → chips (capped, see the note below)
--   · retention: old rounds, bets, hands and logs delete themselves
--  Run after supabase_casino.sql. Safe to re-run.
-- ============================================================================

-- ---------------------------------------------------------------- house secret
-- Seeds the wheel. No policies, so no client can ever read it: without this a player
-- could compute the next pocket themselves, since the outcome is derived from the
-- round number rather than rolled at a random moment.
create table if not exists public.casino_secret (
  k text primary key,
  v text not null
);
alter table public.casino_secret enable row level security;

insert into public.casino_secret (k, v)
  values ('wheel', encode(gen_random_bytes(32), 'hex'))
  on conflict (k) do nothing;

-- ---------------------------------------------------------------- rounds & bets
create table if not exists public.roulette_rounds (
  id          bigint primary key,            -- floor(epoch / 25): the round IS the clock
  pocket      int,
  colour      text,
  resolved_at timestamptz,
  created_at  timestamptz not null default now()
);
alter table public.roulette_rounds enable row level security;
drop policy if exists "read rounds" on public.roulette_rounds;
create policy "read rounds" on public.roulette_rounds for select using (auth.uid() is not null);

create table if not exists public.roulette_bets (
  id         bigserial primary key,
  round_id   bigint not null,
  user_id    uuid   not null references auth.users (id) on delete cascade,
  username   text,                            -- denormalised so the live table needs no joins
  pick       text   not null check (pick in ('red','black','green')),
  amount     bigint not null check (amount > 0),
  payout     bigint,
  settled    boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists roulette_bets_round_idx on public.roulette_bets (round_id);
alter table public.roulette_bets enable row level security;

-- Everyone at the table sees the bets on the table - that is the point of playing together.
drop policy if exists "read table bets" on public.roulette_bets;
create policy "read table bets" on public.roulette_bets
  for select using (auth.uid() is not null);
-- but only the functions below may write one
drop policy if exists "no client writes" on public.roulette_bets;

-- ---------------------------------------------------------------- retention
-- The user was right that this fills up: a round every 25 seconds is ~3,500 rows a day
-- before anyone even bets. Nothing here needs a scheduler - each call sweeps a little.
create or replace function public.casino_sweep()
returns void
language plpgsql security definer set search_path = public
as $$
begin
  delete from public.roulette_bets   where created_at < now() - interval '2 hours';
  delete from public.roulette_rounds where created_at < now() - interval '2 hours';
  delete from public.casino_log      where created_at < now() - interval '7 days';
  delete from public.bj_hands        where state = 'done' and updated_at < now() - interval '1 day';
end $$;

-- ---------------------------------------------------------------- the wheel
create or replace function public.roulette_now()
returns bigint language sql stable as $$
  select floor(extract(epoch from now()) / 25)::bigint;
$$;

-- Outcome is a pure function of (round number, secret). Every player who asks gets the
-- same answer, so no background worker has to be running for the wheel to have spun.
create or replace function public.roulette_pocket(round bigint)
returns int
language plpgsql security definer set search_path = public
as $$
declare s text; h text;
begin
  select v into s from public.casino_secret where k = 'wheel';
  h := md5(s || ':' || round::text);
  return (('x' || substr(h, 1, 8))::bit(32)::bigint % 37)::int;
end $$;

create or replace function public.roulette_colour(pocket int)
returns text language sql immutable as $$
  select case when pocket = 0 then 'green'
              when pocket = any (array[1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36])
              then 'red' else 'black' end;
$$;

-- Settle every round whose 25 seconds are up but whose bets have not been paid.
create or replace function public.roulette_settle()
returns void
language plpgsql security definer set search_path = public
as $$
declare r record; p int; c text;
begin
  for r in
    select distinct b.round_id
      from public.roulette_bets b
     where b.settled = false and b.round_id < public.roulette_now()
  loop
    p := public.roulette_pocket(r.round_id);
    c := public.roulette_colour(p);

    insert into public.roulette_rounds (id, pocket, colour, resolved_at)
         values (r.round_id, p, c, now())
    on conflict (id) do update set pocket = excluded.pocket, colour = excluded.colour,
                                   resolved_at = excluded.resolved_at;

    -- winners are paid, losers already had the stake taken when they bet
    update public.wallets w
       set chips = w.chips + b.amount * (case when b.pick = 'green' then 36 else 2 end),
           lifetime_won = w.lifetime_won + b.amount * (case when b.pick = 'green' then 35 else 1 end),
           updated_at = now()
      from public.roulette_bets b
     where b.round_id = r.round_id and b.settled = false and b.pick = c and w.user_id = b.user_id;

    update public.roulette_bets b
       set settled = true,
           payout = case when b.pick = c
                         then b.amount * (case when b.pick = 'green' then 36 else 2 end)
                         else 0 end
     where b.round_id = r.round_id and b.settled = false;

    update public.wallets w
       set lifetime_lost = w.lifetime_lost + b.amount
      from public.roulette_bets b
     where b.round_id = r.round_id and b.pick <> c and w.user_id = b.user_id
       and b.payout = 0;
  end loop;
end $$;

-- One call the client can poll: settles what is due, sweeps old rows, and returns the
-- state of the table - the clock, this round's bets from everyone, and the last result.
create or replace function public.roulette_table()
returns jsonb
language plpgsql security definer set search_path = public
as $$
declare cur bigint; ends timestamptz; last record; bets jsonb; mine jsonb; w public.wallets;
begin
  w   := public.wallet_row();
  cur := public.roulette_now();
  perform public.roulette_settle();
  if random() < 0.05 then perform public.casino_sweep(); end if;   -- amortised cleanup

  ends := to_timestamp((cur + 1) * 25);

  select * into last from public.roulette_rounds
   where resolved_at is not null order by id desc limit 1;

  select coalesce(jsonb_agg(jsonb_build_object(
           'who', coalesce(b.username, 'player'), 'pick', b.pick, 'amount', b.amount,
           'me', b.user_id = auth.uid()) order by b.id), '[]'::jsonb)
    into bets
    from public.roulette_bets b where b.round_id = cur;

  select coalesce(jsonb_agg(jsonb_build_object('pick', pick, 'amount', amount)), '[]'::jsonb)
    into mine
    from public.roulette_bets where round_id = cur and user_id = auth.uid();

  return jsonb_build_object(
    'round', cur,
    'endsAt', ends,
    'secondsLeft', greatest(0, round(extract(epoch from (ends - now()))))::int,
    'open', extract(epoch from (ends - now())) > 3,      -- no more bets in the last 3 seconds
    'bets', bets, 'mine', mine, 'chips', w.chips,
    'last', case when last is null then null else
      jsonb_build_object('round', last.id, 'pocket', last.pocket, 'colour', last.colour) end);
end $$;

create or replace function public.roulette_bet(pick text, amount bigint)
returns jsonb
language plpgsql security definer set search_path = public
as $$
declare w public.wallets; cur bigint; ends timestamptz; nm text;
begin
  w := public.wallet_row();
  if pick not in ('red','black','green') then raise exception 'bad pick'; end if;
  if amount <= 0 then raise exception 'bet must be positive'; end if;
  if w.chips < amount then
    return jsonb_build_object('ok', false, 'reason', 'not enough chips', 'chips', w.chips);
  end if;

  cur  := public.roulette_now();
  ends := to_timestamp((cur + 1) * 25);
  if extract(epoch from (ends - now())) <= 3 then
    return jsonb_build_object('ok', false, 'reason', 'no more bets — wait for the next round',
                              'chips', w.chips);
  end if;

  select username into nm from public.profiles where id = auth.uid();

  update public.wallets set chips = chips - amount, updated_at = now()
   where user_id = auth.uid() returning * into w;

  insert into public.roulette_bets (round_id, user_id, username, pick, amount)
       values (cur, auth.uid(), coalesce(nm, 'player'), pick, amount);

  return jsonb_build_object('ok', true, 'chips', w.chips, 'round', cur);
end $$;

-- ---------------------------------------------------------------- coins → chips
-- The reverse of cashing out, and the weaker half of the pair: study coins are written by
-- the browser, so the server cannot verify the player really had them. The daily cap is
-- what keeps a forged balance from becoming unlimited chips to take off someone in a duel.
create or replace function public.casino_buy_chips(coins bigint)
returns jsonb
language plpgsql security definer set search_path = public
as $$
declare w public.wallets; got bigint; used bigint; cap bigint := 1000;
begin
  w := public.wallet_row();
  if coins <= 0 then raise exception 'amount must be positive'; end if;
  got := coins * 5;                                   -- 1 study coin = 5 chips, the cash-out rate

  select coalesce(sum(delta), 0) into used
    from public.casino_log
   where user_id = auth.uid() and game = 'buyin' and created_at > now() - interval '24 hours';

  if used + got > cap then
    return jsonb_build_object('ok', false,
      'reason', 'daily buy-in limit reached (' || cap || ' chips per 24h)',
      'remaining', greatest(0, cap - used), 'chips', w.chips);
  end if;

  update public.wallets set chips = chips + got, updated_at = now()
   where user_id = auth.uid() returning * into w;
  insert into public.casino_log (user_id, game, bet, delta, detail)
       values (auth.uid(), 'buyin', 0, got, jsonb_build_object('coins', coins));

  return jsonb_build_object('ok', true, 'chips', w.chips, 'got', got,
                            'remaining', cap - used - got);
end $$;

-- ---------------------------------------------------------------- permissions
do $$
declare f text;
begin
  foreach f in array array['roulette_table()','roulette_bet(text,bigint)',
                           'casino_buy_chips(bigint)','roulette_now()']
  loop
    execute format('revoke all on function public.%s from public, anon;', f);
    execute format('grant execute on function public.%s to authenticated;', f);
  end loop;
end $$;
revoke all on function public.roulette_pocket(bigint) from public, anon, authenticated;
revoke all on function public.roulette_settle() from public, anon, authenticated;
revoke all on function public.casino_sweep() from public, anon, authenticated;

notify pgrst, 'reload schema';

-- ---------------------------------------------------------------- verify
select 'rounds' as t, count(*) from public.roulette_rounds
union all select 'bets', count(*) from public.roulette_bets
union all select 'secret set', count(*) from public.casino_secret where k = 'wheel';


-- ############################################################ 04_duel.sql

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


-- ############################################################ 05_duel_v2.sql

-- ============================================================================
--  Neon Grid — Question Duel v2: exam questions, and the answer after every question
--  Run after supabase_duel.sql. Safe to re-run. Generated by gen_duel_v2.py — edit that.
--
--  * The answer key is rebuilt from the current bank (1201 questions). Two answers had been
--    corrected in the app since the first key was written, so a duel marked them wrong.
--  * A duel can be played on one practice exam (1-19) or on any. The exams are the
--    bank cut into 65s in bank order, so exam n is questions (n-1)*65 .. n*65-1.
--    Someone on "any exam" can sit down with someone on a particular one; the exam wins.
--  * Every finished question is written to duels.hist with its answer and both picks, so
--    each player sees what the answer was, and what the other side chose, once it is over.
--    Nothing about the question in play is revealed.
--  * Moving a question on now takes the row first: both players poll, and two calls that
--    both saw the clock run out could otherwise skip a question between them.
--  * Roulette: the wheel spun forever whenever nobody had bet — the finished round was never
--    written down, so there was no result to land on. The table now records it.
-- ============================================================================

-- ---------------------------------------------------------------- answer key
-- (the answer key is written by the last part of setup.sql, from the exam's bank)

-- ---------------------------------------------------------------- columns
alter table public.duels add column if not exists exam int not null default 0;   -- 0 = any exam
alter table public.duels add column if not exists hist jsonb not null default '[]'::jsonb;

-- ---------------------------------------------------------------- exams
create or replace function public.duel_exam_len() returns int
language sql immutable as $$ select 50; $$;

create or replace function public.duel_exam_count() returns int
language sql stable security definer set search_path = public
as $$
  -- by the highest number, not the count: questions answered row by row are not in the key
  select coalesce((select max(k::int) from jsonb_object_keys((select ans from public.answer_key where id = 1)) as k)
              / public.duel_exam_len() + 1, 0)::int;
$$;

-- five questions, from one exam or from all of them
create or replace function public.duel_pick_questions(ex int)
returns int[]
language plpgsql security definer set search_path = public
as $$
declare ids int[];
begin
  select array_agg(k) into ids from (
    select key::int as k
      from jsonb_object_keys((select ans from public.answer_key where id = 1)) as key
     where ex = 0
        or key::int between (ex - 1) * public.duel_exam_len() and ex * public.duel_exam_len() - 1
     order by random()
     limit 5
  ) s;
  return ids;
end $$;
revoke all on function public.duel_pick_questions(int) from public, anon, authenticated;

-- ---------------------------------------------------------------- history
-- Write the question in play to hist, once. Only ever called on a question that is over.
create or replace function public.duel_log_turn(d public.duels)
returns public.duels
language plpgsql security definer set search_path = public
as $$
begin
  if d.status <> 'active' or jsonb_array_length(d.hist) > d.turn then return d; end if;
  update public.duels
     set hist = hist || jsonb_build_array(jsonb_build_object(
           'q',   d.q_ids[d.turn + 1],
           'ans', to_jsonb(public.duel_answers(d.q_ids[d.turn + 1])),
           'ap',  to_jsonb(d.a_pick), 'bp',  to_jsonb(d.b_pick),
           'aok', d.a_ok,             'bok', d.b_ok)),
         updated_at = now()
   where id = d.id returning * into d;
  return d;
end $$;
revoke all on function public.duel_log_turn(public.duels) from public, anon, authenticated;

-- ---------------------------------------------------------------- view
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
    'id', d.id, 'status', d.status, 'stake', d.stake, 'turn', d.turn, 'exam', d.exam,
    'count', coalesce(array_length(d.q_ids, 1), 5),
    'question', case when d.status = 'active' then d.q_ids[d.turn + 1] else null end,
    'you',      jsonb_build_object('name', case when iam_a then d.a_name else d.b_name end,
                                   'score', case when iam_a then d.a_score else d.b_score end,
                                   'answered', answered),
    'them',     jsonb_build_object('name', case when iam_a then d.b_name else d.a_name end,
                                   'score', case when iam_a then d.b_score else d.a_score end,
                                   -- only that they answered, never what they chose
                                   'answered', theirs is not null),
    -- questions that are over: the answer and both picks, from the caller's side
    'hist', coalesce((
      select jsonb_agg(jsonb_build_object(
               'q', e -> 'q', 'answer', e -> 'ans',
               'you',    case when iam_a then e -> 'ap'  else e -> 'bp'  end,
               'them',   case when iam_a then e -> 'bp'  else e -> 'ap'  end,
               'youOk',  case when iam_a then e -> 'aok' else e -> 'bok' end,
               'themOk', case when iam_a then e -> 'bok' else e -> 'aok' end) order by n)
        from jsonb_array_elements(d.hist) with ordinality as t(e, n)), '[]'::jsonb),
    'secondsTotal', public.duel_seconds(),
    'secondsLeft', case when d.status = 'active' and d.turn_start is not null
                        then greatest(0, public.duel_seconds()
                                          - round(extract(epoch from (now() - d.turn_start))))::int
                        else null end,
    'winner', d.winner, 'reason', d.reason,
    'youWon', (d.winner is not null and d.winner = me));
end $$;

-- ---------------------------------------------------------------- settle and advance
create or replace function public.duel_finish(d public.duels, win uuid, why text)
returns public.duels
language plpgsql security definer set search_path = public
as $$
declare cur public.duels;
begin
  -- both players poll, so two calls can decide the same duel is over at once: take the row
  -- first, or each pays the pot out
  select * into cur from public.duels where id = d.id for update;
  if cur.id is null then return d; end if;
  if cur.status = 'done' then return cur; end if;
  d := public.duel_log_turn(cur);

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
               jsonb_build_object('reason', why, 'exam', d.exam));
  return d;
end $$;
revoke all on function public.duel_finish(public.duels, uuid, text) from public, anon, authenticated;

create or replace function public.duel_next(d public.duels)
returns public.duels
language plpgsql security definer set search_path = public
as $$
declare cur public.duels;
begin
  -- both players poll duel_state; two calls that saw the same clock run out must move the
  -- duel on by one question, not two
  select * into cur from public.duels where id = d.id for update;
  if cur.id is null then return d; end if;
  if cur.status <> 'active' or cur.turn <> d.turn then return cur; end if;
  d := public.duel_log_turn(cur);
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

-- ---------------------------------------------------------------- queue
-- The one-argument version is dropped rather than overloaded: PostgREST picks a function by
-- its argument names, and two candidates for {stake} would make every call ambiguous. A page
-- still on the old build sends {stake} alone and lands here with exam = 0.
drop function if exists public.duel_find(bigint);
create or replace function public.duel_find(stake bigint, exam int default 0)
returns jsonb
language plpgsql security definer set search_path = public
as $$
declare w public.wallets; d public.duels; nm text; ex int; use_ex int;
begin
  w := public.wallet_row();
  if duel_find.stake <= 0 then raise exception 'stake must be positive'; end if;
  ex := coalesce(duel_find.exam, 0);
  if ex < 0 or ex > public.duel_exam_count() then ex := 0; end if;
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

  -- a seat at the same stake, on the same exam first; "any exam" sits with anyone
  select * into d from public.duels dd
   where dd.status = 'waiting' and dd.stake = duel_find.stake and dd.a <> auth.uid()
     and (dd.exam = ex or dd.exam = 0 or ex = 0)
   order by (dd.exam = ex) desc, dd.created_at
   limit 1
   for update skip locked;

  if d.id is not null then
    use_ex := case when d.exam <> 0 then d.exam else ex end;
    update public.duels
       set b = auth.uid(), b_name = nm, status = 'active', exam = use_ex,
           q_ids = public.duel_pick_questions(use_ex), hist = '[]'::jsonb,
           turn = 0, turn_start = now(), updated_at = now()
     where id = d.id returning * into d;
    update public.wallets set chips = chips - duel_find.stake, updated_at = now()
     where user_id = auth.uid();
  else
    insert into public.duels (stake, a, a_name, status, exam)
         values (duel_find.stake, auth.uid(), nm, 'waiting', ex) returning * into d;
    update public.wallets set chips = chips - duel_find.stake, updated_at = now()
     where user_id = auth.uid();
  end if;

  select * into w from public.wallets where user_id = auth.uid();
  return jsonb_build_object('ok', true, 'duel', public.duel_view(d), 'chips', w.chips);
end $$;

-- ---------------------------------------------------------------- roulette: the wheel that never landed
-- supabase_duel.sql added roulette_mark() to write down the round that just finished, so the
-- wheel has a result to land on when nobody bet on it — but nothing ever called it. With no
-- bets there were no rounds at all (and the sweep clears old ones), "last" stayed null, and
-- every client spun forever. The table now marks the previous round whenever anyone looks.
create or replace function public.roulette_table()
returns jsonb
language plpgsql security definer set search_path = public
as $$
declare cur bigint; ends timestamptz; last record; bets jsonb; mine jsonb; w public.wallets;
begin
  w   := public.wallet_row();
  cur := public.roulette_now();
  perform public.roulette_settle();
  perform public.roulette_mark(cur - 1);
  if random() < 0.05 then perform public.casino_sweep(); end if;   -- amortised cleanup

  ends := to_timestamp((cur + 1) * 25);

  select * into last from public.roulette_rounds
   where resolved_at is not null and id < cur order by id desc limit 1;

  select coalesce(jsonb_agg(jsonb_build_object(
           'who', coalesce(b.username, 'player'), 'pick', b.pick, 'amount', b.amount,
           'me', b.user_id = auth.uid()) order by b.id), '[]'::jsonb)
    into bets
    from public.roulette_bets b where b.round_id = cur;

  select coalesce(jsonb_agg(jsonb_build_object('pick', pick, 'amount', amount)), '[]'::jsonb)
    into mine
    from public.roulette_bets where round_id = cur and user_id = auth.uid();

  return jsonb_build_object(
    'round', cur,
    'endsAt', ends,
    'secondsLeft', greatest(0, round(extract(epoch from (ends - now()))))::int,
    'open', extract(epoch from (ends - now())) > 3,      -- no more bets in the last 3 seconds
    'bets', bets, 'mine', mine, 'chips', w.chips,
    'last', case when last is null then null else
      jsonb_build_object('round', last.id, 'pocket', last.pocket, 'colour', last.colour) end);
end $$;

-- ---------------------------------------------------------------- permissions
do $$
declare f text;
begin
  foreach f in array array['duel_find(bigint,int)','duel_state(uuid)','duel_answer(uuid,text[])',
                           'duel_leave(uuid)','duel_seconds()','roulette_table()']
  loop
    execute format('revoke all on function public.%s from public, anon;', f);
    execute format('grant execute on function public.%s to authenticated;', f);
  end loop;
  execute 'revoke all on function public.duel_exam_count() from public, anon, authenticated';
end $$;

notify pgrst, 'reload schema';

-- ---------------------------------------------------------------- verify
-- expect: 1201 questions in the key, 19 exams, the new columns, one duel_find
select (select count(*) from jsonb_object_keys((select ans from public.answer_key where id = 1))) as questions,
       public.duel_exam_count() as exams,
       (select count(*) from information_schema.columns
         where table_name = 'duels' and column_name in ('exam','hist')) as new_columns,
       (select count(*) from pg_proc where proname = 'duel_find') as duel_find_versions;


-- ############################################################ 06_exam_history.sql

-- Neon Grid — exam history, one row per exam
-- Run this once in the Supabase SQL editor (Dashboard → SQL Editor → New query). Safe to run
-- again: every statement is guarded.
--
-- Each exam you submit is kept as its own row: the questions, every answer, the score. A
-- change to one exam (a redo, an edit, finishing it later) updates that one row straight away,
-- instead of travelling inside the whole profile. The app still keeps a copy in the profile
-- too, so nothing is lost if this table has not been created yet.
--
-- Row-level security: a player can read and write only their own rows. The publishable key in
-- the page identifies the project, not a user, so do not skip the policies.

create table if not exists public.exam_history (
  user_id     uuid        not null references auth.users (id) on delete cascade,
  hid         text        not null,
  exam        jsonb       not null,
  updated_at  timestamptz not null default now(),
  primary key (user_id, hid)
);

comment on table public.exam_history is 'Per-user Neon Grid exam history. One row per submitted exam.';

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'exam_history_hid_shape') then
    alter table public.exam_history
      add constraint exam_history_hid_shape check (hid ~ '^[A-Za-z0-9_-]{1,40}$');
  end if;
  -- one exam is ~3 KB; anything near this is not an exam
  if not exists (select 1 from pg_constraint where conname = 'exam_history_size') then
    alter table public.exam_history
      add constraint exam_history_size check (pg_column_size(exam) < 32768);
  end if;
end
$$;

alter table public.exam_history enable row level security;

drop policy if exists "read own exams"   on public.exam_history;
drop policy if exists "insert own exams" on public.exam_history;
drop policy if exists "update own exams" on public.exam_history;
drop policy if exists "delete own exams" on public.exam_history;

create policy "read own exams"   on public.exam_history for select using (auth.uid() = user_id);
create policy "insert own exams" on public.exam_history for insert with check (auth.uid() = user_id);
create policy "update own exams" on public.exam_history for update
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "delete own exams" on public.exam_history for delete using (auth.uid() = user_id);

grant select, insert, update, delete on public.exam_history to authenticated;

drop trigger if exists exam_history_touch on public.exam_history;
create or replace function public.exam_history_touch() returns trigger
language plpgsql as $$ begin new.updated_at = now(); return new; end; $$;
create trigger exam_history_touch before update on public.exam_history
  for each row execute function public.exam_history_touch();

notify pgrst, 'reload schema';


-- ############################################################ 07_leaderboard.sql

-- ============================================================================
--  Skyforge — weekly leaderboard: correct answers this week, every player
--  Run after supabase_setup.sql. Safe to re-run.
--
--  Profiles are private (row-level security: you read your own row only), and that stays so.
--  This one function reads them with the owner's rights and hands back only what a leaderboard
--  shows: a rank, a username and a count — never a profile, an id or anyone's other numbers.
--
--  The count is profile.wk.dev: correct answers this week per device, written by the app. It is
--  the browser's own number, like the rest of the profile, so it is bounded here: a value that
--  is not a plain number counts as 0 (it cannot break the board for everyone), and a week is
--  capped at 5000 (more than a person answers in a week).
-- ============================================================================

create or replace function public.leaderboard_week(wk text, lim int default 10)
returns jsonb
language plpgsql stable security definer set search_path = public
as $$
declare me uuid := auth.uid(); n int; res jsonb;
begin
  if me is null then
    return jsonb_build_object('ok', false, 'reason', 'sign in to see the leaderboard');
  end if;
  -- the week is named by the date of its Sunday: '2026-09-20'
  if wk is null or wk !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then
    return jsonb_build_object('ok', false, 'reason', 'bad week');
  end if;
  n := greatest(1, least(coalesce(lim, 10), 50));

  with s as (
    select p.id,
           coalesce(nullif(p.username, ''), 'player') as name,
           least(5000, coalesce((
             select sum(case when e.value ~ '^[0-9]{1,6}$' then e.value::int else 0 end)
               from jsonb_each_text(case when jsonb_typeof(p.profile -> 'wk' -> 'dev') = 'object'
                                         then p.profile -> 'wk' -> 'dev' else '{}'::jsonb end) e
           ), 0))::int as c
      from public.profiles p
     where p.profile -> 'wk' ->> 'key' = wk
  ), r as (
    select id, name, c, rank() over (order by c desc) as rk from s where c > 0
  )
  select jsonb_build_object(
           'ok', true, 'week', wk,
           'players', (select count(*) from r),
           'top', coalesce((select jsonb_agg(jsonb_build_object('rank', t.rk, 'name', t.name, 'c', t.c,
                                                                 'me', t.id = me) order by t.rk, t.name)
                              from (select * from r order by rk, name limit n) t), '[]'::jsonb),
           'me', (select jsonb_build_object('rank', rk, 'c', c) from r where id = me))
    into res;
  return res;
end $$;

revoke all on function public.leaderboard_week(text, int) from public, anon;
grant execute on function public.leaderboard_week(text, int) to authenticated;

notify pgrst, 'reload schema';

-- verify: expect one function
select count(*) as leaderboard_functions from pg_proc where proname = 'leaderboard_week';


-- ############################################################ 08_tournament.sql

-- ============================================================================
--  Skyforge — Casino tournament: you and seven bots, three knockout rounds
--  Run after supabase_casino.sql, supabase_duel.sql and supabase_duel_v2.sql. Safe to re-run.
--
--  Eight seats: you and seven bots with people's names. Quarter-final, semi-final, final. Each
--  match is five practice-exam questions, two minutes each; more right answers wins, a tie
--  goes to sudden-death questions. Bots answer at human-looking moments and are right about
--  two times in three. Win the final and the pot is yours: eight times the buy-in.
--
--  Everything that decides chips happens here, not in the browser: which questions, whether an
--  answer is right (the duel's answer key), the clock, the bots' answers and the payout. The
--  browser is told a bot's answer only after it has answered that question itself.
--
--  The bots' seven buy-ins are the house's, so a win makes chips. Starts are held to five a day
--  to keep that from being farmed.
-- ============================================================================

create table if not exists public.tournaments (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  buyin      bigint not null check (buyin > 0),
  exam       int not null default 0,                      -- 0 = any exam
  status     text not null default 'active',              -- active | won | lost
  phase      text not null default 'play',                -- play | between (after a won round)
  round      int  not null default 1,                     -- 1 quarter-final, 2 semi-final, 3 final
  players    jsonb not null,                              -- 8 seats [{name, bot}]; seat 0 is you
  alive      int[] not null default '{0,1,2,3,4,5,6,7}',  -- seats still in, in bracket order
  results    jsonb not null default '[]'::jsonb,          -- every match: {round, a, b, sa, sb, w}
  used       int[] not null default '{}',                 -- questions already asked
  opp        int,                                         -- seat you are playing now
  m_q        int[] not null default '{}',                 -- this match's questions
  m_bot      jsonb not null default '[]'::jsonb,          -- per question {ok, t}: secret until you answer it
  m_log      jsonb not null default '[]'::jsonb,          -- per answered question {q, ans, pick, ok, bot}
  m_start    timestamptz,                                 -- when the question in play opened
  payout     bigint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists tournaments_user_idx on public.tournaments (user_id, created_at desc);
-- one open tournament per player, whatever races past the checks
create unique index if not exists tournaments_one_active on public.tournaments (user_id) where status = 'active';
alter table public.tournaments enable row level security;
-- No policies on purpose: the bots' answers are in the row, so only the functions below read it.

-- ---------------------------------------------------------------- constants
create or replace function public.tourney_seconds() returns int language sql immutable as $$ select 120; $$;
create or replace function public.tourney_daily() returns int language sql immutable as $$ select 5; $$;

-- A bot's answer to one question: right about two times in three, at a moment a person might
-- answer — mostly half a minute to a minute and a half in, now and then quick, now and then
-- close to the wire.
create or replace function public.tourney_bot_answer()
returns jsonb language plpgsql volatile as $$
declare r float := random(); t int;
begin
  t := case when r < 0.15 then 8 + floor(random() * 15)::int
            when r < 0.85 then 25 + floor(random() * 65)::int
            else 90 + floor(random() * 25)::int end;
  return jsonb_build_object('ok', random() < 2.0/3.0, 't', t);
end $$;

-- n questions from the exam (or any), none asked before in this tournament
create or replace function public.tourney_pick(ex int, used int[], n int)
returns int[] language plpgsql security definer set search_path = public as $$
declare ids int[];
begin
  select array_agg(k) into ids from (
    select key::int as k from jsonb_object_keys((select ans from public.answer_key where id = 1)) as key
     where (ex = 0 or key::int between (ex - 1) * public.duel_exam_len() and ex * public.duel_exam_len() - 1)
       and not (key::int = any(coalesce(used, '{}')))
     order by random() limit n) s;
  if coalesce(array_length(ids, 1), 0) < n and ex <> 0 then
    return public.tourney_pick(0, used, n);             -- an exam run dry: any exam
  end if;
  if coalesce(array_length(ids, 1), 0) < n and coalesce(array_length(used, 1), 0) > 0 then
    return public.tourney_pick(0, '{}', n);             -- the whole bank asked: questions repeat
  end if;
  return ids;
end $$;

-- two bots play a match: five questions each at two in three, sudden death on a tie
create or replace function public.tourney_botmatch()
returns int[] language plpgsql volatile as $$
declare sa int := 0; sb int := 0; k int;
begin
  for k in 1..5 loop
    if random() < 2.0/3.0 then sa := sa + 1; end if;
    if random() < 2.0/3.0 then sb := sb + 1; end if;
  end loop;
  while sa = sb loop
    if random() < 2.0/3.0 then sa := sa + 1; end if;
    if random() < 2.0/3.0 then sb := sb + 1; end if;
  end loop;
  return array[sa, sb];
end $$;

-- ---------------------------------------------------------------- the view the browser gets
create or replace function public.tourney_view(t public.tournaments)
returns jsonb language plpgsql stable set search_path = public as $$
declare i int; n int; el int; b jsonb; w public.wallets;
begin
  if t.id is null then return null; end if;
  i := jsonb_array_length(t.m_log);
  n := coalesce(array_length(t.m_q, 1), 0);
  el := case when t.m_start is null then 0 else floor(extract(epoch from (now() - t.m_start)))::int end;
  b := case when t.status = 'active' and t.phase = 'play' and i < n then t.m_bot -> i else null end;
  select * into w from public.wallets where user_id = t.user_id;
  return jsonb_build_object(
    'id', t.id, 'status', t.status, 'phase', t.phase, 'round', t.round, 'buyin', t.buyin,
    'pot', t.buyin * 8, 'payout', t.payout, 'exam', t.exam,
    'players', (select jsonb_agg(p -> 'name' order by n2) from jsonb_array_elements(t.players) with ordinality as x(p, n2)),
    'alive', to_jsonb(t.alive), 'results', t.results, 'opp', t.opp,
    'question', case when b is not null then to_jsonb(t.m_q[i + 1]) else null end,
    'i', i, 'n', n,
    'secondsTotal', public.tourney_seconds(),
    'secondsLeft', case when b is not null then greatest(0, public.tourney_seconds() - el) else null end,
    -- when the bot will have answered the question in play — not whether it is right
    'oppAt', case when b is not null then (b ->> 't')::int else null end,
    'you', (select count(*) from jsonb_array_elements(t.m_log) e where (e ->> 'ok')::boolean),
    'them', (select count(*) from jsonb_array_elements(t.m_log) e where (e ->> 'bot')::boolean),
    'log', t.m_log,
    'chips', coalesce(w.chips, 0));
end $$;

-- ---------------------------------------------------------------- bracket bookkeeping
-- Play every other match of the round, then (if you are out) every round after, so the
-- bracket always ends with a champion.
create or replace function public.tourney_rest(t public.tournaments, from_pair int, to_end boolean)
returns public.tournaments language plpgsql security definer set search_path = public as $$
declare k int; a int; b int; sc int[]; nxt int[]; res jsonb := t.results; al int[] := t.alive; rd int := t.round;
begin
  loop
    nxt := '{}';
    for k in 0 .. (coalesce(array_length(al, 1), 0) / 2) - 1 loop
      a := al[k * 2 + 1]; b := al[k * 2 + 2];
      if k < from_pair then
        -- already played (yours): its winner is recorded last for this round
        nxt := nxt || (select (e ->> 'w')::int from jsonb_array_elements(res) e
                        where (e ->> 'round')::int = rd and ((e ->> 'a')::int = a or (e ->> 'b')::int = a)
                        order by 1 limit 1);
      else
        sc := public.tourney_botmatch();
        res := res || jsonb_build_array(jsonb_build_object('round', rd, 'a', a, 'b', b, 'sa', sc[1], 'sb', sc[2],
                                                           'w', case when sc[1] > sc[2] then a else b end));
        nxt := nxt || case when sc[1] > sc[2] then a else b end;
      end if;
    end loop;
    al := nxt;
    exit when not to_end or coalesce(array_length(al, 1), 0) <= 1;
    rd := rd + 1; from_pair := 0;
  end loop;
  t.results := res; t.alive := al;
  return t;
end $$;

-- a new match against t.opp: five questions, the bot's five answers
create or replace function public.tourney_new_match(t public.tournaments)
returns public.tournaments language plpgsql security definer set search_path = public as $$
declare qs int[]; bots jsonb := '[]'::jsonb; k int;
begin
  qs := public.tourney_pick(t.exam, t.used, 5);
  for k in 1..coalesce(array_length(qs, 1), 0) loop bots := bots || jsonb_build_array(public.tourney_bot_answer()); end loop;
  t.m_q := qs; t.m_bot := bots; t.m_log := '[]'::jsonb; t.used := t.used || qs;
  t.m_start := now(); t.phase := 'play';
  return t;
end $$;

-- a lost tournament: the buy-in is booked as lost, once
create or replace function public.tourney_book_loss(t public.tournaments)
returns void language sql security definer set search_path = public as $$
  update public.wallets set lifetime_lost = lifetime_lost + t.buyin, updated_at = now() where user_id = t.user_id;
  insert into public.casino_log (user_id, game, bet, delta, detail)
       values (t.user_id, 'tourney', t.buyin, -t.buyin, jsonb_build_object('lost', true, 'round', t.round));
$$;

-- After an answered (or timed-out) question: the next one, sudden death, or the end of the match.
create or replace function public.tourney_after(t public.tournaments)
returns public.tournaments language plpgsql security definer set search_path = public as $$
declare i int; n int; you int; them int; extra int[]; won boolean;
begin
  i := jsonb_array_length(t.m_log); n := coalesce(array_length(t.m_q, 1), 0);
  if i < n then t.m_start := now(); return t; end if;
  you  := (select count(*) from jsonb_array_elements(t.m_log) e where (e ->> 'ok')::boolean);
  them := (select count(*) from jsonb_array_elements(t.m_log) e where (e ->> 'bot')::boolean);
  if you = them and n < 8 then                                   -- sudden death: one more each
    extra := public.tourney_pick(t.exam, t.used, 1);
    t.m_q := t.m_q || extra; t.used := t.used || extra;
    t.m_bot := t.m_bot || jsonb_build_array(public.tourney_bot_answer());
    t.m_start := now();
    return t;
  end if;
  won := case when you = them then random() < 0.5 else you > them end;   -- still level after 3: a coin
  t.results := t.results || jsonb_build_array(jsonb_build_object('round', t.round, 'a', 0, 'b', t.opp,
                 'sa', you, 'sb', them, 'w', case when won then 0 else t.opp end, 'you', true));
  if not won then
    t.status := 'lost'; t.phase := 'between'; t.m_start := null;
    perform public.tourney_book_loss(t);
    t := public.tourney_rest(t, 1, true);                          -- the bracket still finishes
    return t;
  end if;
  t := public.tourney_rest(t, 1, false);                           -- the other matches of this round
  if t.round >= 3 then
    t.status := 'won'; t.phase := 'between'; t.m_start := null; t.payout := t.buyin * 8;
    update public.wallets set chips = chips + t.payout,
           lifetime_won = lifetime_won + (t.payout - t.buyin), updated_at = now()
     where user_id = t.user_id;
    insert into public.casino_log (user_id, game, bet, delta, detail)
         values (t.user_id, 'tourney', t.buyin, t.payout - t.buyin, jsonb_build_object('won', true));
    return t;
  end if;
  t.round := t.round + 1; t.phase := 'between'; t.m_start := null;
  t.opp := t.alive[2];                                             -- you are always first in your pair
  return t;
end $$;

-- ---------------------------------------------------------------- what the browser calls
create or replace function public.tourney_start(buyin bigint, exam int default 0)
returns jsonb language plpgsql security definer set search_path = public as $$
declare w public.wallets; t public.tournaments; ex int; nm text; names text[]; pool text[] :=
  array['Maya','Omer','Noa','Daniel','Lior','Yael','Amit','Tamar','Ethan','Sarah','Priya','Kenji',
        'Lucas','Ava','Mateo','Zoe','Aarav','Hana','Ilan','Mika','Rafael','Chloe','Yuki','Nadia',
        'Oren','Leah','Sam','Dana','Eitan','Roni','Itai','Shira','Gal','Ben','Adi','Tom'];
begin
  w := public.wallet_row();
  -- Take the wallet row first. Starts fired at once all read "none open, fewer than five today"
  -- before any had committed; holding the row makes the next one wait and then see this one.
  select * into w from public.wallets where user_id = auth.uid() for update;
  -- one at a time: an open tournament comes back instead of a second
  select * into t from public.tournaments where user_id = auth.uid() and status = 'active'
   order by created_at desc limit 1;
  if t.id is not null then return jsonb_build_object('ok', true, 'resumed', true, 't', public.tourney_view(t), 'chips', w.chips); end if;
  if tourney_start.buyin not in (10, 25, 50, 100, 250) then
    return jsonb_build_object('ok', false, 'reason', 'pick a buy-in of 10, 25, 50, 100 or 250 chips', 'chips', w.chips);
  end if;
  if (select count(*) from public.tournaments where user_id = auth.uid()
        and created_at > now() - interval '1 day') >= public.tourney_daily() then
    return jsonb_build_object('ok', false, 'reason', 'five tournaments a day — come back tomorrow', 'chips', w.chips);
  end if;
  if w.chips < tourney_start.buyin then
    return jsonb_build_object('ok', false, 'reason', 'not enough chips', 'chips', w.chips);
  end if;
  ex := coalesce(tourney_start.exam, 0);
  if ex < 0 or ex > public.duel_exam_count() then ex := 0; end if;
  select username into nm from public.profiles where id = auth.uid();
  select array_agg(x) into names from (select x from unnest(pool) x order by random() limit 7) s;
  -- the buy-in leaves the wallet now; it is booked as won or lost when the tournament ends
  update public.wallets set chips = chips - tourney_start.buyin, updated_at = now()
   where user_id = auth.uid();
  delete from public.tournaments where user_id = auth.uid() and created_at < now() - interval '7 days';
  insert into public.tournaments (user_id, buyin, exam, players, opp)
       values (auth.uid(), tourney_start.buyin, ex,
               jsonb_build_array(jsonb_build_object('name', coalesce(nm, 'you'), 'bot', false)) ||
               (select jsonb_agg(jsonb_build_object('name', x, 'bot', true)) from unnest(names) x),
               1)
    returning * into t;
  t := public.tourney_new_match(t);
  update public.tournaments set m_q = t.m_q, m_bot = t.m_bot, m_log = t.m_log, used = t.used,
         m_start = t.m_start, phase = t.phase, updated_at = now() where id = t.id;
  select * into w from public.wallets where user_id = auth.uid();
  return jsonb_build_object('ok', true, 't', public.tourney_view(t), 'chips', w.chips);
end $$;

-- save every field the helpers may have changed
create or replace function public.tourney_save(t public.tournaments)
returns void language sql security definer set search_path = public as $$
  update public.tournaments set status = t.status, phase = t.phase, round = t.round, alive = t.alive,
         results = t.results, used = t.used, opp = t.opp, m_q = t.m_q, m_bot = t.m_bot, m_log = t.m_log,
         m_start = t.m_start, payout = t.payout, updated_at = now()
   where id = t.id;
$$;

-- The question in play ran out: it counts as unanswered (wrong), and the match moves on.
create or replace function public.tourney_timeout(t public.tournaments)
returns public.tournaments language plpgsql security definer set search_path = public as $$
declare i int := jsonb_array_length(t.m_log);
begin
  t.m_log := t.m_log || jsonb_build_array(jsonb_build_object(
    'q', t.m_q[i + 1], 'ans', to_jsonb(public.duel_answers(t.m_q[i + 1])), 'pick', null,
    'ok', false, 'bot', (t.m_bot -> i ->> 'ok')::boolean, 'late', true));
  return public.tourney_after(t);
end $$;

create or replace function public.tourney_state(tid uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare t public.tournaments; w public.wallets;
begin
  w := public.wallet_row();
  select * into t from public.tournaments where id = tid and user_id = auth.uid() for update;
  if t.id is null then return jsonb_build_object('ok', false, 'reason', 'no such tournament'); end if;
  -- out of time at the clock's own two minutes: the page shows 0:00 then, and asks. (The two
  -- seconds of grace are for an answer already on its way, in tourney_answer.)
  if t.status = 'active' and t.phase = 'play' and t.m_start is not null
     and jsonb_array_length(t.m_log) < coalesce(array_length(t.m_q, 1), 0)
     and now() - t.m_start >= (public.tourney_seconds() || ' seconds')::interval then
    t := public.tourney_timeout(t);
    perform public.tourney_save(t);
  end if;
  select * into w from public.wallets where user_id = auth.uid();
  return jsonb_build_object('ok', true, 't', public.tourney_view(t), 'chips', w.chips);
end $$;

-- The one-argument-less version is dropped rather than overloaded: PostgREST picks a function by
-- its argument names, and two candidates would make every call ambiguous.
drop function if exists public.tourney_answer(uuid, text[]);
create or replace function public.tourney_answer(tid uuid, picks text[], qi int default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare t public.tournaments; w public.wallets; i int; q int; correct text[]; ok boolean;
begin
  w := public.wallet_row();
  select * into t from public.tournaments where id = tid and user_id = auth.uid() for update;
  if t.id is null then return jsonb_build_object('ok', false, 'reason', 'no such tournament'); end if;
  i := jsonb_array_length(t.m_log);
  if t.status <> 'active' or t.phase <> 'play' or i >= coalesce(array_length(t.m_q, 1), 0) then
    return jsonb_build_object('ok', true, 't', public.tourney_view(t), 'chips', w.chips);
  end if;
  -- an answer is for the question it was given on: one that arrives after that question has
  -- closed (0:00, a second tap) must not become the answer to the next, unseen one
  if qi is not null and qi <> i then
    return jsonb_build_object('ok', true, 'stale', true, 't', public.tourney_view(t), 'chips', w.chips);
  end if;
  if now() - t.m_start > ((public.tourney_seconds() + 2) || ' seconds')::interval then
    t := public.tourney_timeout(t);                               -- too late: it counts as unanswered
  else
    q := t.m_q[i + 1];
    correct := public.duel_answers(q);
    ok := correct is not null and picks is not null
          and array_length(picks, 1) = array_length(correct, 1) and picks @> correct and correct @> picks;
    t.m_log := t.m_log || jsonb_build_array(jsonb_build_object(
      'q', q, 'ans', to_jsonb(correct), 'pick', to_jsonb(picks), 'ok', ok, 'bot', (t.m_bot -> i ->> 'ok')::boolean));
    t := public.tourney_after(t);
  end if;
  perform public.tourney_save(t);
  select * into w from public.wallets where user_id = auth.uid();
  return jsonb_build_object('ok', true, 't', public.tourney_view(t), 'chips', w.chips);
end $$;

-- after a won round, when you are ready: the next match
create or replace function public.tourney_next(tid uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare t public.tournaments; w public.wallets;
begin
  w := public.wallet_row();
  select * into t from public.tournaments where id = tid and user_id = auth.uid() for update;
  if t.id is null then return jsonb_build_object('ok', false, 'reason', 'no such tournament'); end if;
  if t.status = 'active' and t.phase = 'between' then
    t := public.tourney_new_match(t);
    perform public.tourney_save(t);
  end if;
  return jsonb_build_object('ok', true, 't', public.tourney_view(t), 'chips', w.chips);
end $$;

-- walking out concedes: the buy-in stays in the pot
create or replace function public.tourney_leave(tid uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare t public.tournaments; w public.wallets; you int; them int;
begin
  w := public.wallet_row();
  select * into t from public.tournaments where id = tid and user_id = auth.uid() for update;
  if t.id is null then return jsonb_build_object('ok', false, 'reason', 'no such tournament'); end if;
  if t.status = 'active' then
    you  := (select count(*) from jsonb_array_elements(t.m_log) e where (e ->> 'ok')::boolean);
    them := (select count(*) from jsonb_array_elements(t.m_log) e where (e ->> 'bot')::boolean);
    -- between rounds m_log is the match already won, not the one being walked out of
    if t.phase = 'between' then you := 0; them := 0; end if;
    t.results := t.results || jsonb_build_array(jsonb_build_object('round', t.round, 'a', 0, 'b', t.opp,
                   'sa', you, 'sb', greatest(them, you + 1), 'w', t.opp, 'you', true, 'left', true));
    t.status := 'lost'; t.phase := 'between'; t.m_start := null;
    perform public.tourney_book_loss(t);
    t := public.tourney_rest(t, 1, true);
    perform public.tourney_save(t);
  end if;
  return jsonb_build_object('ok', true, 't', public.tourney_view(t), 'chips', w.chips);
end $$;

-- the tournament you have open, if any — for picking it up after a reload
create or replace function public.tourney_current()
returns jsonb language plpgsql security definer set search_path = public as $$
declare t public.tournaments; w public.wallets; left_today int;
begin
  w := public.wallet_row();
  select * into t from public.tournaments where user_id = auth.uid() and status = 'active'
   order by created_at desc limit 1;
  left_today := greatest(0, public.tourney_daily() - (select count(*)::int from public.tournaments
                  where user_id = auth.uid() and created_at > now() - interval '1 day'));
  return jsonb_build_object('ok', true, 't', public.tourney_view(t), 'chips', w.chips, 'left', left_today);
end $$;

-- ---------------------------------------------------------------- permissions
do $$
declare f text;
begin
  foreach f in array array['tourney_start(bigint,int)','tourney_state(uuid)','tourney_answer(uuid,text[],int)',
                           'tourney_next(uuid)','tourney_leave(uuid)','tourney_current()']
  loop
    execute format('revoke all on function public.%s from public, anon;', f);
    execute format('grant execute on function public.%s to authenticated;', f);
  end loop;
  foreach f in array array['tourney_pick(int,int[],int)','tourney_rest(public.tournaments,int,boolean)',
                           'tourney_new_match(public.tournaments)','tourney_after(public.tournaments)',
                           'tourney_save(public.tournaments)','tourney_timeout(public.tournaments)',
                           'tourney_view(public.tournaments)','tourney_bot_answer()','tourney_botmatch()',
                           'tourney_book_loss(public.tournaments)']
  loop
    execute format('revoke all on function public.%s from public, anon, authenticated;', f);
  end loop;
end $$;

notify pgrst, 'reload schema';

-- verify: expect the table and six callable functions
select (select count(*) from information_schema.tables where table_name = 'tournaments') as tables,
       (select count(*) from pg_proc where proname in ('tourney_start','tourney_state','tourney_answer',
          'tourney_next','tourney_leave','tourney_current')) as functions;


-- ############################################################ the answer key (846 questions)
-- Duels and tournaments are marked on the server, so a player cannot simply claim a right
-- answer. This is the only copy of the answers the server has; nobody can read it through
-- the API (row-level security, no policies).
insert into public.answer_key (id, ans) values (1, '{"0":["A","C"],"1":["A"],"2":["D"],"3":["C"],"4":["B"],"5":["B","D"],"6":["B"],"7":["D"],"8":["C"],"9":["B"],"10":["B"],"11":["A"],"12":["D"],"13":["D"],"14":["C"],"15":["A"],"16":["C"],"17":["A"],"18":["B"],"19":["A"],"20":["B"],"21":["A"],"22":["B"],"23":["C"],"24":["C"],"25":["D"],"26":["D"],"27":["A","C"],"28":["B"],"29":["B"],"30":["C"],"31":["B","D","E"],"32":["C"],"33":["B","D"],"34":["C"],"35":["C"],"36":["B"],"37":["D"],"38":["D"],"39":["A"],"40":["D"],"41":["D"],"42":["A"],"43":["A"],"44":["D"],"45":["C"],"46":["B"],"47":["A"],"48":["A"],"49":["B"],"50":["D"],"51":["A"],"52":["B"],"53":["B"],"54":["B"],"55":["B","C"],"56":["A"],"57":["B"],"58":["C"],"59":["D"],"60":["A"],"61":["B"],"62":["D"],"63":["C"],"64":["C"],"65":["A"],"66":["D"],"67":["A"],"68":["A"],"69":["C"],"70":["C"],"71":["A"],"72":["B"],"73":["B"],"74":["B"],"75":["B"],"76":["D"],"77":["B"],"78":["D"],"79":["D"],"80":["C"],"81":["C","D"],"82":["C"],"83":["C"],"84":["A"],"85":["B","D"],"86":["B"],"87":["A","C","D"],"88":["B"],"89":["A"],"90":["D"],"91":["C"],"92":["B","D"],"93":["A"],"94":["B","C"],"95":["D"],"96":["C"],"97":["D"],"98":["A"],"99":["C"],"100":["A"],"101":["D"],"102":["D"],"103":["C"],"104":["A"],"105":["D"],"106":["B"],"107":["C"],"108":["A"],"109":["B"],"110":["A"],"111":["B"],"112":["C"],"113":["C"],"114":["A"],"115":["C","D"],"116":["D"],"117":["C"],"118":["B"],"119":["C"],"120":["A","C"],"121":["D"],"122":["A","D"],"123":["B"],"124":["A"],"125":["B"],"126":["D"],"127":["A"],"128":["B"],"129":["B"],"130":["B"],"131":["A","B"],"132":["D"],"133":["C"],"134":["B"],"135":["D"],"136":["A"],"137":["D"],"138":["A"],"139":["A"],"140":["C"],"141":["B"],"142":["C"],"143":["B"],"144":["D"],"145":["A"],"146":["C"],"147":["C"],"148":["D"],"149":["B"],"150":["B"],"151":["A","D"],"152":["A"],"153":["D"],"154":["B"],"155":["A"],"156":["C"],"157":["A"],"158":["C"],"159":["A"],"160":["D"],"161":["C"],"162":["B"],"163":["C"],"164":["A"],"165":["C"],"166":["A"],"167":["B"],"168":["D"],"169":["D"],"170":["C"],"171":["B"],"172":["A"],"173":["B"],"174":["A"],"175":["C"],"176":["B"],"177":["D"],"178":["B"],"179":["B","C"],"180":["A"],"181":["D"],"182":["B"],"183":["C"],"184":["D"],"185":["D"],"186":["C"],"187":["B"],"188":["A","B"],"189":["A"],"190":["B"],"191":["D"],"192":["D"],"193":["C"],"194":["A","D"],"195":["D"],"196":["B"],"197":["B"],"198":["A"],"199":["C"],"200":["D"],"201":["B"],"202":["D"],"203":["A"],"204":["A"],"205":["A"],"206":["B"],"207":["A"],"208":["D"],"209":["A","D","E"],"210":["A"],"211":["B"],"212":["B"],"213":["C"],"214":["C"],"215":["C"],"216":["D"],"217":["C"],"218":["C"],"219":["D"],"220":["B"],"221":["A","C"],"222":["C"],"223":["B"],"224":["A"],"225":["B"],"226":["B"],"227":["C"],"228":["D"],"229":["C"],"230":["A"],"231":["A"],"232":["A"],"233":["A","C"],"234":["C"],"235":["C","D"],"236":["A"],"237":["D"],"238":["A"],"239":["B","D"],"240":["B"],"241":["D"],"242":["B"],"243":["B"],"244":["D"],"245":["D"],"246":["C"],"247":["B"],"248":["D"],"249":["A"],"250":["D"],"251":["D"],"252":["A"],"253":["D"],"254":["D"],"255":["C"],"256":["B","C"],"257":["A"],"258":["D"],"259":["B"],"260":["D"],"261":["A"],"262":["A","B"],"263":["C"],"264":["D"],"265":["D"],"266":["B"],"267":["B","C"],"268":["B"],"269":["B"],"270":["B"],"271":["B"],"272":["C"],"273":["A"],"274":["B"],"275":["B"],"276":["B"],"277":["C"],"278":["C"],"279":["C"],"280":["A","C"],"281":["B"],"282":["A"],"283":["C"],"284":["A"],"285":["A"],"286":["D"],"287":["A","C"],"288":["A"],"289":["A"],"290":["D"],"291":["B"],"292":["C"],"293":["A"],"294":["C"],"295":["C"],"296":["A"],"297":["C","D"],"298":["B"],"299":["B"],"300":["A"],"301":["D"],"302":["D"],"303":["A"],"304":["A","C"],"305":["B"],"306":["A"],"307":["C"],"308":["D"],"309":["D"],"310":["C","D"],"311":["B"],"312":["B"],"313":["A"],"314":["A"],"315":["A"],"316":["C"],"317":["C"],"318":["C"],"319":["B"],"320":["C"],"321":["A","D"],"322":["D"],"323":["A"],"324":["B"],"325":["B"],"326":["C"],"327":["A"],"328":["D"],"329":["A","C"],"330":["B"],"331":["C"],"332":["B"],"333":["C"],"334":["A"],"335":["B"],"336":["D"],"337":["C"],"338":["D"],"339":["C"],"340":["A"],"341":["A"],"342":["B"],"343":["D"],"344":["D"],"345":["A","C"],"346":["B"],"347":["B"],"348":["C"],"349":["B"],"350":["D"],"351":["A"],"352":["D"],"353":["A"],"354":["A","D"],"355":["A"],"356":["A"],"357":["A","D"],"358":["D"],"359":["A","D"],"360":["B"],"361":["B"],"362":["C"],"363":["C"],"364":["B"],"365":["A"],"366":["D"],"367":["A"],"368":["C"],"369":["A"],"370":["C"],"371":["B"],"372":["C"],"373":["B"],"374":["A"],"375":["B"],"376":["A"],"377":["C"],"378":["B"],"379":["D"],"380":["C"],"381":["D"],"382":["C"],"383":["B"],"384":["D"],"385":["C"],"386":["A"],"387":["B"],"388":["C"],"389":["C","D"],"390":["D"],"391":["C"],"392":["C","D"],"393":["B"],"394":["B"],"395":["A"],"396":["D"],"397":["B"],"398":["D"],"399":["A"],"400":["D"],"401":["B"],"402":["C"],"403":["C"],"404":["B"],"405":["A","B"],"406":["A"],"407":["D"],"408":["B"],"409":["A"],"410":["D"],"411":["A"],"412":["C"],"413":["A"],"414":["D"],"415":["D"],"416":["B","D"],"417":["C","D"],"418":["A"],"419":["A"],"420":["B"],"421":["B"],"422":["C"],"423":["A"],"424":["B"],"425":["B"],"426":["D"],"427":["B"],"428":["D"],"429":["B"],"430":["A","D"],"431":["C"],"432":["B"],"433":["A"],"434":["A"],"435":["B"],"436":["A"],"437":["D"],"438":["D"],"439":["C"],"440":["C"],"441":["A"],"442":["C"],"443":["D"],"444":["C"],"445":["D"],"446":["C"],"447":["B","D"],"448":["A","B"],"449":["B"],"450":["D"],"451":["B","C"],"452":["B"],"453":["A"],"454":["A","D"],"455":["C"],"456":["A"],"457":["B"],"458":["B","C"],"459":["D"],"460":["A"],"461":["D"],"462":["C"],"463":["C"],"464":["D"],"465":["B","D"],"466":["C"],"467":["A"],"468":["B"],"469":["B"],"470":["B"],"471":["A"],"472":["A"],"473":["C"],"474":["B"],"475":["A","D"],"476":["A","B","C"],"477":["B"],"478":["B"],"479":["A"],"480":["D"],"481":["D"],"482":["C"],"483":["C"],"484":["D"],"485":["A"],"486":["C"],"487":["B"],"488":["A"],"489":["A"],"490":["C"],"491":["B"],"492":["A"],"493":["A"],"494":["C"],"495":["D"],"496":["D"],"497":["D"],"498":["C"],"499":["B"],"500":["B"],"501":["A"],"502":["D"],"503":["C"],"504":["B"],"505":["A"],"506":["D"],"507":["C"],"508":["B"],"509":["A"],"510":["D"],"511":["C"],"512":["B"],"513":["A"],"514":["D"],"515":["C"],"516":["B"],"517":["A"],"518":["D"],"519":["C"],"520":["B"],"521":["A"],"522":["D"],"523":["C"],"524":["B"],"525":["A"],"526":["D"],"527":["C"],"528":["B"],"529":["A"],"530":["D"],"531":["C"],"532":["B"],"533":["A"],"534":["D"],"535":["B"],"536":["A"],"537":["D"],"538":["C"],"539":["B"],"540":["A"],"541":["D"],"542":["C"],"543":["B"],"544":["A"],"545":["D"],"546":["C"],"547":["B"],"548":["A"],"549":["D"],"551":["C"],"554":["C"],"555":["C"],"556":["A"],"557":["D"],"558":["C"],"559":["B"],"560":["D"],"561":["A"],"564":["C"],"565":["A"],"566":["A"],"567":["D"],"568":["A"],"569":["B"],"570":["C"],"571":["D"],"572":["B"],"574":["D"],"575":["C"],"576":["D"],"577":["B"],"579":["C"],"580":["B"],"581":["B"],"582":["D"],"584":["C"],"585":["D"],"586":["C"],"587":["A"],"588":["C"],"589":["A","C"],"590":["C"],"591":["C"],"592":["B"],"593":["C"],"597":["D"],"598":["B"],"599":["C"],"600":["A"],"602":["A"],"604":["B"],"605":["C"],"606":["C"],"607":["B"],"608":["D"],"610":["B"],"612":["C"],"613":["B"],"614":["B"],"615":["C"],"616":["D"],"617":["A"],"618":["D"],"619":["A"],"621":["C"],"624":["A"],"625":["B"],"626":["A"],"627":["D"],"628":["A"],"630":["B"],"631":["D"],"632":["B"],"633":["A"],"634":["A"],"635":["A"],"636":["B"],"637":["A"],"638":["D"],"639":["C"],"640":["B"],"641":["B"],"642":["D"],"643":["A"],"644":["B"],"645":["B"],"646":["C"],"647":["A"],"649":["A"],"650":["D"],"651":["A"],"652":["A","C"],"653":["A"],"654":["D"],"655":["C"],"656":["D"],"657":["A","D"],"658":["C"],"659":["C"],"660":["B"],"661":["C"],"662":["B"],"665":["D"],"667":["A"],"668":["A"],"671":["C"],"672":["C"],"674":["D"],"676":["D"],"677":["A"],"678":["C"],"679":["D"],"680":["A"],"681":["C"],"682":["C"],"683":["A"],"684":["A"],"685":["B"],"686":["D"],"687":["A"],"688":["C"],"689":["B"],"690":["D"],"691":["A"],"692":["B"],"693":["C","D"],"694":["B"],"695":["C"],"697":["D"],"699":["D"],"700":["A"],"701":["A"],"702":["A"],"703":["A"],"704":["B"],"705":["D"],"706":["B"],"707":["C"],"708":["B"],"709":["C"],"710":["B"],"711":["A"],"712":["D"],"713":["D"],"714":["B"],"715":["A"],"716":["B","D"],"717":["C"],"718":["A"],"719":["B"],"720":["D"],"721":["A"],"722":["C"],"723":["B"],"724":["A"],"725":["D"],"726":["D"],"727":["B"],"728":["A"],"729":["D"],"730":["B"],"731":["A"],"732":["A"],"733":["A"],"734":["C"],"735":["A"],"736":["B"],"737":["D"],"738":["D"],"739":["B"],"740":["B"],"741":["A"],"743":["C"],"745":["C"],"746":["B"],"747":["D"],"748":["D"],"749":["B"],"750":["D"],"751":["D"],"752":["B"],"753":["B"],"755":["D"],"758":["D"],"759":["B"],"760":["C"],"762":["C"],"763":["B"],"764":["B"],"766":["D"],"767":["A"],"768":["B"],"769":["C"],"770":["B"],"771":["A"],"772":["A"],"773":["D"],"774":["C"],"775":["D"],"776":["B"],"777":["B"],"779":["C"],"780":["D"],"781":["A"],"782":["D"],"783":["C"],"784":["C"],"786":["A"],"787":["A"],"788":["B"],"789":["C"],"790":["B"],"791":["C"],"792":["B"],"793":["C"],"794":["A"],"795":["C"],"796":["B"],"797":["D"],"798":["D"],"799":["D"],"800":["D"],"801":["D"],"802":["D"],"803":["B"],"804":["C"],"805":["A"],"806":["D"],"807":["A"],"808":["A"],"809":["D"],"810":["C"],"811":["A"],"812":["A"],"813":["C"],"814":["D"],"815":["B"],"817":["A"],"818":["B"],"820":["C"],"821":["A"],"822":["B"],"823":["C"],"824":["D"],"826":["D"],"828":["C"],"831":["A"],"832":["C"],"834":["B"],"835":["B"],"837":["B"],"838":["B"],"839":["C"],"840":["B"],"841":["A"],"842":["D"],"843":["B"],"844":["C"],"845":["C"],"849":["A"],"850":["A"],"851":["C"],"852":["D"],"853":["B","C"],"854":["C"],"856":["A"],"857":["D"],"858":["C"],"860":["A"],"861":["C"],"862":["C","D"],"863":["D"],"864":["C"],"865":["B"],"866":["A"],"868":["D"],"869":["C"],"870":["A"],"871":["C"],"872":["B"],"873":["D"],"874":["D"],"875":["B"],"876":["B"],"877":["A","D"],"878":["B"],"879":["A"],"880":["B"],"881":["D"],"882":["C"],"883":["B"],"884":["C"],"885":["B"],"886":["D"],"887":["B"],"889":["A","D"],"890":["A"],"891":["B"],"892":["B"],"893":["D"],"894":["A"],"895":["C"],"896":["B"],"897":["C"],"899":["A"]}'::jsonb)
on conflict (id) do update set ans = excluded.ans;

-- check: the numbers below should be 846 questions, 18 exams, and every table with rowsecurity = true
select (select count(*) from jsonb_object_keys((select ans from public.answer_key where id = 1))) as questions,
       public.duel_exam_count() as exams;
select tablename, rowsecurity from pg_tables where schemaname = 'public' order by tablename;
