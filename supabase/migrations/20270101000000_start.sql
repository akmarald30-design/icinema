-- База iCinema: авторы, сериалы, серии, покупки, жалобы и правила доступа к ним.
-- Правила стоят в самой базе, поэтому их нельзя обойти, изменив приложение.

-- Supabase по умолчанию разрешает приложению всё. Забираем и дальше выдаём поштучно.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;
alter default privileges revoke execute on functions from public;

create table public.settings (
  id boolean primary key default true check (id),
  -- Пока true, покупки ненастоящие. Перед запуском с деньгами поставить false.
  test_mode boolean not null default true
);
insert into public.settings default values;

create table public.authors (
  id uuid primary key references auth.users on delete cascade,
  name text not null check (char_length(btrim(name)) between 2 and 40),
  agreed_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- Кто проверяет сериалы. Добавляется только вручную в панели Supabase.
create table public.moderators (
  id uuid primary key references auth.users on delete cascade
);

create table public.series (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null default auth.uid() references public.authors on delete restrict,
  name text not null check (char_length(btrim(name)) between 1 and 40),
  genre text not null check (genre in ('Драма', 'Триллер', 'Фэнтези', 'Фантастика', 'Мульт', 'Комедия')),
  age text not null check (age in ('0+', '6+', '12+', '16+')),
  hook text not null default 'Что было дальше?' check (char_length(hook) between 1 and 60),
  about text not null default '' check (char_length(about) <= 160),
  free integer not null default 2 check (free between 1 and 5),
  price integer not null default 500 check (price between 100 and 100000),
  status text not null default 'draft' check (status in ('draft', 'review', 'live', 'rejected', 'blocked')),
  reject_reason text,
  created_at timestamptz not null default now(),
  live_at timestamptz
);
create index on public.series (author_id);
create index on public.series (live_at desc) where status = 'live';

create table public.episodes (
  id uuid primary key default gen_random_uuid(),
  series_id uuid not null references public.series on delete cascade,
  number integer not null check (number between 1 and 200),
  video_path text not null unique,
  seconds integer check (seconds between 1 and 1800),
  unique (series_id, number),
  -- Файл лежит в папке своего сериала: чужое видео подставить нельзя.
  check (split_part(video_path, '/', 1) = series_id::text)
);

create table public.purchases (
  user_id uuid not null references auth.users on delete cascade,
  series_id uuid not null references public.series on delete restrict,
  price integer not null,
  source text not null check (source in ('test', 'app_store', 'google_play')),
  created_at timestamptz not null default now(),
  primary key (user_id, series_id)
);
create index on public.purchases (series_id);

create table public.subscriptions (
  user_id uuid primary key references auth.users on delete cascade,
  plan text not null check (plan in ('month', 'half')),
  until timestamptz not null,
  source text not null check (source in ('test', 'app_store', 'google_play'))
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  series_id uuid not null references public.series on delete cascade,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  reason text not null check (char_length(reason) between 1 and 300),
  created_at timestamptz not null default now(),
  unique (series_id, user_id)
);

-- Помощники. Закрытая схема: приложение не может вызвать их напрямую.
create schema private;
grant usage on schema private to anon, authenticated;

create function private.is_moderator() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.moderators where id = (select auth.uid()))
$$;

create function private.can_edit(series uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.series s
    where s.id = series and s.author_id = (select auth.uid()) and s.status in ('draft', 'rejected'))
$$;

-- Главное правило: кто может смотреть серию.
create function private.can_watch(series uuid, episode integer) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.is_moderator() or exists (
    select 1 from public.series s where s.id = series and (
      s.author_id = (select auth.uid())
      or (s.status = 'live' and (
        episode <= s.free
        or exists (select 1 from public.purchases p where p.series_id = s.id and p.user_id = (select auth.uid()))
        or exists (select 1 from public.subscriptions b where b.user_id = (select auth.uid()) and b.until > now())
      ))
    ))
$$;

create function private.can_watch_file(path text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.episodes e where e.video_path = path and private.can_watch(e.series_id, e.number))
$$;

create function private.can_edit_file(path text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.series s
    where s.id::text = split_part(path, '/', 1) and private.can_edit(s.id))
$$;
revoke execute on all functions in schema private from public;
grant execute on all functions in schema private to anon, authenticated;

alter table public.settings enable row level security;
alter table public.authors enable row level security;
alter table public.moderators enable row level security;
alter table public.series enable row level security;
alter table public.episodes enable row level security;
alter table public.purchases enable row level security;
alter table public.subscriptions enable row level security;
alter table public.reports enable row level security;

revoke all on all tables in schema public from anon, authenticated;
grant select on public.settings, public.authors, public.series, public.episodes to anon, authenticated;
grant select on public.purchases, public.subscriptions, public.reports to authenticated;
grant insert (id, name), update (name) on public.authors to authenticated;
-- Состояние сериала («в каталоге» и так далее) автор сам менять не может.
grant insert (name, genre, age, hook, about, free, price), update (name, genre, age, hook, about, free, price), delete on public.series to authenticated;
grant insert (series_id, number, video_path, seconds), update (number), delete on public.episodes to authenticated;
grant insert (series_id, reason) on public.reports to authenticated;

create policy "видно всем" on public.settings for select using (true);

create policy "имя автора видно всем" on public.authors for select using (true);
create policy "стать автором" on public.authors for insert to authenticated
  with check (id = (select auth.uid()) and not coalesce((select (auth.jwt() ->> 'is_anonymous')::boolean), false));
create policy "менять своё имя" on public.authors for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "каталог, свои и на проверке" on public.series for select
  using (status = 'live' or author_id = (select auth.uid()) or (select private.is_moderator()));
create policy "создать свой" on public.series for insert to authenticated
  with check (author_id = (select auth.uid()));
create policy "править до проверки" on public.series for update to authenticated
  using (author_id = (select auth.uid()) and status in ('draft', 'rejected')) with check (author_id = (select auth.uid()));
create policy "удалить до проверки" on public.series for delete to authenticated
  using (author_id = (select auth.uid()) and status in ('draft', 'rejected'));

create policy "список серий видимого сериала" on public.episodes for select
  using (exists (select 1 from public.series s where s.id = series_id));
create policy "добавить до проверки" on public.episodes for insert to authenticated with check (private.can_edit(series_id));
create policy "переставить до проверки" on public.episodes for update to authenticated using (private.can_edit(series_id)) with check (private.can_edit(series_id));
create policy "убрать до проверки" on public.episodes for delete to authenticated using (private.can_edit(series_id));

create policy "свои покупки" on public.purchases for select to authenticated using (user_id = (select auth.uid()));
create policy "своя подписка" on public.subscriptions for select to authenticated using (user_id = (select auth.uid()));

create policy "пожаловаться" on public.reports for insert to authenticated with check (
  user_id = (select auth.uid()) and exists (select 1 from public.series s where s.id = series_id and s.status = 'live'));
create policy "жалобы видит проверяющий" on public.reports for select to authenticated using ((select private.is_moderator()));

-- Действия приложения.

-- Автор отправляет сериал на проверку. Серии должны идти подряд с первой, а файлы уже лежать на сервере.
create function public.submit_series(target uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare total integer; last integer; files integer;
begin
  perform 1 from public.series s where s.id = target for update;
  if not private.can_edit(target) then raise exception 'not_allowed'; end if;
  select count(*), max(e.number), count(o.name) into total, last, files
    from public.episodes e left join storage.objects o on o.bucket_id = 'videos' and o.name = e.video_path
    where e.series_id = target;
  if total = 0 then raise exception 'no_episodes'; end if;
  if last <> total then raise exception 'episodes_gap'; end if;
  if files <> total then raise exception 'files_missing'; end if;
  update public.series set status = 'review', reject_reason = null where id = target;
end $$;

create function public.review_series(target uuid, approve boolean, reason text default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_moderator() then raise exception 'not_allowed'; end if;
  if not approve and coalesce(btrim(reason), '') = '' then raise exception 'reason_required'; end if;
  update public.series set status = case when approve then 'live' else 'rejected' end,
    reject_reason = case when approve then null else reason end,
    live_at = case when approve then now() end
    where id = target and status = 'review';
  if not found then raise exception 'not_in_review'; end if;
end $$;

-- Снять сериал с показа, например после жалобы.
create function public.block_series(target uuid, reason text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_moderator() then raise exception 'not_allowed'; end if;
  update public.series set status = 'blocked', reject_reason = reason where id = target and status = 'live';
  if not found then raise exception 'not_live'; end if;
end $$;

-- Ненастоящая покупка. Работает только в тестовом режиме.
create function public.test_buy(target uuid, kind text) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'not_allowed'; end if;
  if not (select test_mode from public.settings) then raise exception 'test_mode_off'; end if;
  if kind = 'one' then
    insert into public.purchases (user_id, series_id, price, source)
      select me, s.id, s.price, 'test' from public.series s where s.id = target and s.status = 'live'
      on conflict do nothing;
    if not exists (select 1 from public.purchases p where p.user_id = me and p.series_id = target) then raise exception 'not_found'; end if;
  elsif kind in ('month', 'half') then
    insert into public.subscriptions (user_id, plan, until, source)
      values (me, kind, now() + case kind when 'month' then interval '1 month' else interval '6 months' end, 'test')
      on conflict (user_id) do update set plan = excluded.plan, until = excluded.until, source = 'test'
      where public.subscriptions.source = 'test';
  else raise exception 'bad_plan';
  end if;
end $$;

-- Продажи автора: только свои и без данных покупателей.
create function public.my_sales() returns table (series_id uuid, sold bigint, gross bigint)
language sql stable security definer set search_path = '' as $$
  select s.id, count(p.user_id), coalesce(sum(p.price), 0)::bigint
  from public.series s left join public.purchases p on p.series_id = s.id
  where s.author_id = (select auth.uid()) group by s.id
$$;

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.submit_series(uuid), public.review_series(uuid, boolean, text), public.block_series(uuid, text),
  public.test_buy(uuid, text), public.my_sales() to authenticated;

-- Видео лежат в закрытом хранилище. Ссылка на серию выдаётся, только если её можно смотреть.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('videos', 'videos', false, 52428800, array['video/mp4', 'video/quicktime', 'video/webm']);

create policy "смотреть открытые серии" on storage.objects for select
  using (bucket_id = 'videos' and (private.can_watch_file(name) or private.can_edit_file(name)));
create policy "загрузить в свой черновик" on storage.objects for insert to authenticated
  with check (bucket_id = 'videos' and private.can_edit_file(name));
create policy "удалить из своего черновика" on storage.objects for delete to authenticated
  using (bucket_id = 'videos' and private.can_edit_file(name));
