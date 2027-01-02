-- Пригласи друга: одна платная серия в подарок каждому.
create table public.invites (
  user_id uuid primary key references auth.users on delete cascade,
  code text not null unique default substr(replace(gen_random_uuid()::text, '-', ''), 1, 10),
  gifts integer not null default 0 check (gifts >= 0)
);
-- Кто по чьей ссылке пришёл. Один человек приходит только один раз.
create table public.invited (
  friend_id uuid primary key references auth.users on delete cascade,
  by_id uuid references auth.users on delete set null,
  created_at timestamptz not null default now()
);
create index on public.invited (by_id, created_at);
create table public.gift_episodes (
  user_id uuid not null references auth.users on delete cascade,
  series_id uuid not null references public.series on delete cascade,
  number integer not null,
  primary key (user_id, series_id, number)
);
alter table public.invites enable row level security;
alter table public.invited enable row level security;
alter table public.gift_episodes enable row level security;
revoke all on public.invites, public.invited, public.gift_episodes from anon, authenticated;
grant select on public.invites, public.gift_episodes to authenticated;
create policy "свой код" on public.invites for select to authenticated using (user_id = (select auth.uid()));
create policy "свои подарки" on public.gift_episodes for select to authenticated using (user_id = (select auth.uid()));

create function public.my_invite() returns public.invites
language plpgsql security definer set search_path = '' as $$
declare mine public.invites;
begin
  if auth.uid() is null then raise exception 'not_allowed'; end if;
  insert into public.invites (user_id) values (auth.uid()) on conflict do nothing;
  select * into mine from public.invites i where i.user_id = auth.uid();
  return mine;
end $$;

-- Подарок только тем, кто вошёл в аккаунт: иначе можно приглашать самого себя без конца.
create function public.use_invite(invite text) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); owner uuid;
begin
  if me is null or coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) then raise exception 'login_required'; end if;
  select i.user_id into owner from public.invites i where i.code = invite for update;
  if owner is null then raise exception 'not_found'; end if;
  if owner = me then raise exception 'own_code'; end if;
  insert into public.invited (friend_id, by_id) values (me, owner) on conflict do nothing;
  if not found then raise exception 'already_invited'; end if;
  insert into public.invites as i (user_id, gifts) values (me, 1) on conflict (user_id) do update set gifts = i.gifts + 1;
  -- Не больше 10 подарков за 30 дней одному приглашающему.
  if (select count(*) from public.invited v where v.by_id = owner and v.created_at > now() - interval '30 days') <= 10 then
    update public.invites set gifts = gifts + 1 where user_id = owner;
  end if;
end $$;

create function public.open_gift(target uuid, episode integer) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'not_allowed'; end if;
  if not exists (select 1 from public.episodes e join public.series s on s.id = e.series_id where s.id = target and s.status = 'live' and e.number = episode) then raise exception 'not_found'; end if;
  if private.can_watch(target, episode) then return; end if;
  update public.invites set gifts = gifts - 1 where user_id = me and gifts > 0;
  if not found then raise exception 'no_gifts'; end if;
  insert into public.gift_episodes values (me, target, episode);
end $$;

create or replace function private.can_watch(series uuid, episode integer) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.is_moderator() or exists (
    select 1 from public.series s where s.id = series and (
      s.author_id = (select auth.uid())
      or (s.status = 'live' and (
        episode <= s.free
        or exists (select 1 from public.purchases p where p.series_id = s.id and p.user_id = (select auth.uid()))
        or exists (select 1 from public.subscriptions b where b.user_id = (select auth.uid()) and b.until > now())
        or exists (select 1 from public.gift_episodes g where g.series_id = s.id and g.number = can_watch.episode and g.user_id = (select auth.uid()))
      ))
    ))
$$;

revoke execute on function public.my_invite(), public.use_invite(text), public.open_gift(uuid, integer) from public, anon, authenticated;
grant execute on function public.my_invite(), public.use_invite(text), public.open_gift(uuid, integer) to authenticated;
