-- Настоящие деньги: заказы, возвраты и удаление аккаунта.
-- Доступ открывает только сервер, когда банк или магазин подтвердил оплату.

alter table public.purchases drop constraint purchases_source_check;
alter table public.purchases add constraint purchases_source_check check (source in ('test', 'app_store', 'google_play', 'card'));
alter table public.subscriptions drop constraint subscriptions_source_check;
alter table public.subscriptions add constraint subscriptions_source_check check (source in ('test', 'app_store', 'google_play', 'card'));

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  -- После удаления аккаунта заказ остаётся для бухгалтерии, но уже без человека.
  user_id uuid references auth.users on delete set null,
  kind text not null check (kind in ('one', 'month', 'half')),
  series_id uuid references public.series on delete restrict,
  amount integer not null check (amount > 0),
  source text not null check (source in ('app_store', 'google_play', 'card')),
  status text not null default 'new' check (status in ('new', 'paid', 'refunded')),
  -- Номер оплаты у банка или магазина. Один и тот же платёж дважды не засчитать.
  payment_id text,
  created_at timestamptz not null default now(),
  paid_at timestamptz,
  refunded_at timestamptz,
  unique (source, payment_id),
  check ((kind = 'one') = (series_id is not null))
);
create index on public.orders (user_id);
create index on public.orders (series_id) where status = 'paid';
alter table public.orders enable row level security;
revoke all on public.orders from anon, authenticated;
grant select on public.orders to authenticated;
create policy "свои заказы" on public.orders for select to authenticated using (user_id = (select auth.uid()));

-- Зритель нажал «Купить». Сумму считает база, а не приложение.
create function public.create_order(target uuid, kind text, source text) returns public.orders
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); sum integer; made public.orders;
begin
  if me is null then raise exception 'not_allowed'; end if;
  if create_order.kind = 'one' then
    select s.price into sum from public.series s where s.id = target and s.status = 'live';
    if sum is null then raise exception 'not_found'; end if;
    if exists (select 1 from public.purchases p where p.user_id = me and p.series_id = target) then raise exception 'already_owned'; end if;
  elsif create_order.kind = 'month' then sum := 1300; target := null;
  elsif create_order.kind = 'half' then sum := 5994; target := null;
  else raise exception 'bad_plan';
  end if;
  insert into public.orders (user_id, kind, series_id, amount, source)
    values (me, create_order.kind, target, sum, create_order.source) returning * into made;
  return made;
end $$;

-- Вызывает только сервер после проверки ответа банка, Apple или Google. Повторный вызов ничего не меняет.
create function public.confirm_order(target uuid, payment text, paid integer) returns void
language plpgsql security definer set search_path = '' as $$
declare o public.orders;
begin
  select * into o from public.orders where id = target for update;
  if not found then raise exception 'not_found'; end if;
  if coalesce(payment, '') = '' then raise exception 'payment_required'; end if;
  if o.status <> 'new' then
    if o.payment_id = payment then return; end if;
    raise exception 'already_closed';
  end if;
  if paid is distinct from o.amount then raise exception 'wrong_amount'; end if;
  if o.user_id is null then raise exception 'no_user'; end if;
  update public.orders set status = 'paid', payment_id = payment, paid_at = now() where id = target;
  if o.kind = 'one' then
    insert into public.purchases (user_id, series_id, price, source) values (o.user_id, o.series_id, o.amount, o.source)
      on conflict (user_id, series_id) do nothing;
  else
    -- Если подписка ещё идёт, новый срок добавляется к старому.
    insert into public.subscriptions as b (user_id, plan, until, source)
      values (o.user_id, o.kind, now() + case o.kind when 'month' then interval '1 month' else interval '6 months' end, o.source)
      on conflict (user_id) do update set plan = excluded.plan, source = excluded.source,
        until = greatest(b.until, now()) + case excluded.plan when 'month' then interval '1 month' else interval '6 months' end;
  end if;
end $$;

-- Возврат денег закрывает доступ и убирает продажу из дохода автора.
create function public.refund_order(target uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare o public.orders;
begin
  select * into o from public.orders where id = target for update;
  if not found then raise exception 'not_found'; end if;
  if o.status = 'refunded' then return; end if;
  if o.status <> 'paid' then raise exception 'not_paid'; end if;
  update public.orders set status = 'refunded', refunded_at = now() where id = target;
  if o.kind = 'one' then
    -- Если платили дважды, второй оплаченный заказ сохраняет доступ.
    if not exists (select 1 from public.orders x where x.user_id = o.user_id and x.series_id = o.series_id and x.status = 'paid') then
      delete from public.purchases p where p.user_id = o.user_id and p.series_id = o.series_id;
    end if;
  else
    update public.subscriptions b set until = b.until - case o.kind when 'month' then interval '1 month' else interval '6 months' end
      where b.user_id = o.user_id;
  end if;
end $$;

-- Доход автора: оплаченные заказы, а в тесте ещё и тестовые покупки.
create or replace function public.my_sales() returns table (series_id uuid, sold bigint, gross bigint)
language sql stable security definer set search_path = '' as $$
  select s.id, count(x.amount), coalesce(sum(x.amount), 0)::bigint
  from public.series s left join lateral (
    select o.amount from public.orders o where o.series_id = s.id and o.status = 'paid'
    union all
    select p.price from public.purchases p where p.series_id = s.id and p.source = 'test'
  ) x on true
  where s.author_id = (select auth.uid()) group by s.id
$$;

-- Удаление аккаунта. Купленные зрителями сериалы автора остаются у них, имя автора стирается.
alter table public.authors drop constraint authors_id_fkey;
create function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'not_allowed'; end if;
  delete from public.series s where s.author_id = me and s.status in ('draft', 'review', 'rejected')
    and not exists (select 1 from public.orders o where o.series_id = s.id);
  update public.authors set name = 'Автор удалён' where id = me;
  delete from public.authors a where a.id = me and not exists (select 1 from public.series s where s.author_id = me);
  delete from auth.users where id = me;
end $$;

revoke execute on function public.create_order(uuid, text, text), public.confirm_order(uuid, text, integer),
  public.refund_order(uuid), public.delete_my_account() from public, anon, authenticated;
grant execute on function public.create_order(uuid, text, text), public.delete_my_account() to authenticated;
grant execute on function public.confirm_order(uuid, text, integer), public.refund_order(uuid) to service_role;
