-- Проверяет, что правила доступа нельзя обойти. Любая ошибка останавливает проверку.
create schema t; grant usage on schema t to public;
create function t.me(who text, anonymous boolean default false) returns void language plpgsql as $$ begin
  execute 'reset role';
  perform set_config('request.jwt.claims', case when who is null then '' else json_build_object('sub', t.id(who), 'is_anonymous', anonymous)::text end, false);
  execute 'set role ' || case when who is null then 'anon' else 'authenticated' end; end $$;
create function t.id(who text) returns uuid language sql immutable as $$ select md5(who)::uuid $$;
create function t.ok(what text, yes boolean) returns void language plpgsql as $$ begin
  if yes is not true then raise exception 'НЕ ПРОШЛО: %', what; end if; raise notice 'ok  %', what; end $$;
-- Команда должна быть отклонена или никого не затронуть.
create function t.no(what text, command text, expect text default null) returns void language plpgsql as $$ declare n bigint; begin
  begin execute command; get diagnostics n = row_count;
  exception when others then
    if expect is not null and sqlerrm not like '%' || expect || '%' then raise exception 'НЕ ПРОШЛО: %, другая ошибка: %', what, sqlerrm; end if;
    raise notice 'ok  %', what; return; end;
  if n > 0 then raise exception 'НЕ ПРОШЛО: % (удалось)', what; end if; raise notice 'ok  %', what; end $$;
create function t.files() returns bigint language sql as $$ select count(*) from storage.objects $$;
grant execute on all functions in schema t to public;
insert into auth.users select t.id(x) from unnest(array['author', 'thief', 'viewer', 'sub', 'mod', 'guest']) x;
insert into public.moderators values (t.id('mod'));

select t.me('guest', true);
select t.no('гость без входа не становится автором', $$insert into public.authors (id, name) values (t.id('guest'), 'Гость')$$, 'row-level');
select t.me('thief'); insert into public.authors (id, name) values (t.id('thief'), 'Чужой автор');
select t.no('нельзя стать автором за другого', $$insert into public.authors (id, name) values (t.id('author'), 'Подмена')$$, 'row-level');
select t.me('author'); insert into public.authors (id, name) values (t.id('author'), 'Студия');
insert into public.series (name, genre, age, free, price) values ('Сериал', 'Драма', '12+', 2, 500);
select id as s from public.series \gset
select t.no('нельзя сразу создать сериал в каталоге', $$insert into public.series (name, genre, age, status) values ('Х', 'Драма', '0+', 'live')$$, 'permission denied');
select t.no('автор не меняет состояние сам', $$update public.series set status = 'live'$$, 'permission denied');
select t.no('пустой сериал не отправить', format('select public.submit_series(%L)', :'s'), 'no_episodes');
insert into public.episodes (series_id, number, video_path) select :'s', n, :'s' || '/' || n || '.mp4' from unnest(array[1, 2, 4]) n;
select t.no('чужой путь к видео не подставить', format('insert into public.episodes (series_id, number, video_path) values (%L, 9, ''other/9.mp4'')', :'s'), 'check constraint');
select t.no('нельзя пропустить серию', format('select public.submit_series(%L)', :'s'), 'episodes_gap');
update public.episodes set number = 3 where number = 4;
select t.no('без файлов не отправить', format('select public.submit_series(%L)', :'s'), 'files_missing');
insert into storage.objects (bucket_id, name) select 'videos', video_path from public.episodes;
select t.ok('автор видит свои файлы', t.files() = 3);

select t.me('thief');
select t.ok('чужой черновик не виден', (select count(*) from public.series) = 0 and (select count(*) from public.episodes) = 0 and t.files() = 0);
select t.no('в чужой сериал не загрузить', format('insert into storage.objects (bucket_id, name) values (''videos'', %L)', :'s' || '/x.mp4'), 'row-level');
select t.no('чужой сериал не отправить', format('select public.submit_series(%L)', :'s'), 'not_allowed');
select t.me('author'); select public.submit_series(:'s');
select t.ok('сериал на проверке', (select status from public.series) = 'review');
select t.no('на проверке сериал не изменить', $$update public.series set name = 'Другое'$$);
select t.no('на проверке видео не заменить', $$delete from storage.objects$$);
select t.no('на проверке видео не добавить', format('insert into storage.objects (bucket_id, name) values (''videos'', %L)', :'s' || '/new.mp4'), 'row-level');
select t.no('на проверке серии не убрать', $$delete from public.episodes$$);
select t.no('автор не одобряет себя', format('select public.review_series(%L, true)', :'s'), 'not_allowed');
select t.me(null);
select t.ok('до одобрения зрители не видят', (select count(*) from public.series) = 0 and t.files() = 0);

select t.me('mod');
select t.ok('проверяющий видит все видео', t.files() = 3);
select t.no('отказ только с причиной', format('select public.review_series(%L, false)', :'s'), 'reason_required');
select public.review_series(:'s', false, 'Плохой звук');
select t.me('author'); select t.ok('автор видит причину отказа', (select status = 'rejected' and reject_reason = 'Плохой звук' from public.series));
update public.series set about = 'Исправлено'; select public.submit_series(:'s');
select t.me('mod'); select public.review_series(:'s', true);

select t.me(null);
select t.ok('без входа видны каталог и список серий', (select count(*) from public.series) = 1 and (select count(*) from public.episodes) = 3);
select t.ok('без входа открыты только 2 бесплатные', t.files() = 2);
select t.no('без входа не купить', format('select public.test_buy(%L, ''one'')', :'s'), 'permission denied');
select t.me('viewer', true);
select t.ok('до покупки открыты 2', t.files() = 2);
select t.no('покупку не вписать напрямую', format('insert into public.purchases (user_id, series_id, price, source) values (t.id(''viewer''), %L, 1, ''test'')', :'s'), 'permission denied');
select t.no('подписку не вписать напрямую', $$insert into public.subscriptions values (t.id('viewer'), 'month', now() + interval '9 years', 'test')$$, 'permission denied');
select t.no('проверяющим себя не сделать', $$insert into public.moderators values (t.id('viewer'))$$, 'permission denied');
select t.no('тестовый режим не переключить', $$update public.settings set test_mode = true$$, 'permission denied');
select public.test_buy(:'s', 'one'); select public.test_buy(:'s', 'one');
select t.ok('после покупки открыты все', t.files() = 3);
insert into public.reports (series_id, reason) values (:'s', 'Тест');
select t.ok('жалобы другим не видны', (select count(*) from public.reports) = 0);
select t.me('sub'); select t.ok('чужая покупка не открывает и не видна', t.files() = 2 and (select count(*) from public.purchases) = 0);
select public.test_buy(:'s', 'month'); select t.ok('подписка открывает все', t.files() = 3);
reset role; update public.subscriptions set until = now() - interval '1 minute';
select t.me('sub'); select t.ok('подписка закончилась: снова 2', t.files() = 2);
select t.me('author'); select t.ok('автор видит свои продажи', (select sold = 1 and gross = 500 from public.my_sales()));
select t.ok('автор не видит, кто купил', (select count(*) from public.purchases) = 0);
select t.me('thief'); select t.ok('чужих продаж не видно', (select count(*) from public.my_sales()) = 0);
reset role; update public.settings set test_mode = false;
select t.me('sub'); select t.no('с настоящими деньгами тестовая покупка закрыта', format('select public.test_buy(%L, ''one'')', :'s'), 'test_mode_off');
select t.me('mod'); select t.ok('жалобу видит проверяющий', (select count(*) from public.reports) = 1); select public.block_series(:'s', 'Жалоба');
select t.me('viewer'); select t.ok('снятый сериал не виден', (select count(*) from public.series) = 0 and t.files() = 0);
reset role;
