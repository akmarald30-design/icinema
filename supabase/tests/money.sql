-- Деньги: заказ, подтверждение, возврат, удаление аккаунта.
update public.series set status = 'live'; insert into auth.users values (t.id('buyer'));
select t.me('buyer');
select public.test_buy(:'s', 'one') where false;
select t.no('покупка без заказа невозможна', format('insert into public.orders (user_id, kind, series_id, amount, source) values (t.id(''buyer''), ''one'', %L, 1, ''card'')', :'s'), 'permission denied');
select id as o from public.create_order(:'s', 'one', 'card') \gset
select t.ok('сумму ставит база', (select amount = 500 and status = 'new' from public.orders));
select t.ok('без оплаты закрыто', t.files() = 2);
select t.no('зритель сам оплату не подтвердит', format('select public.confirm_order(%L, ''x'', 500)', :'o'), 'permission denied');
select t.no('зритель сам возврат не сделает', format('select public.refund_order(%L)', :'o'), 'permission denied');
reset role; set role service_role;
select t.no('другая сумма не проходит', format('select public.confirm_order(%L, ''pay-1'', 1)', :'o'), 'wrong_amount');
select public.confirm_order(:'o', 'pay-1', 500); select public.confirm_order(:'o', 'pay-1', 500);
select t.no('оплаченный заказ другим платежом не закрыть', format('select public.confirm_order(%L, ''pay-2'', 500)', :'o'), 'already_closed');
select t.me('buyer'); select t.ok('после оплаты открыто', t.files() = 3);
select t.no('второй раз купить нельзя', format('select public.create_order(%L, ''one'', ''card'')', :'s'), 'already_owned');
select id as m from public.create_order(null, 'month', 'card') \gset
reset role; set role service_role;
select t.no('один платёж дважды не засчитать', format('select public.confirm_order(%L, ''pay-1'', 1300)', :'m'), 'duplicate key');
select public.confirm_order(:'m', 'pay-3', 1300);
select t.me('buyer'); select t.ok('подписка на месяц', (select until between now() + interval '27 days' and now() + interval '32 days' from public.subscriptions));
select t.me('thief'); select t.ok('чужие заказы не видны', (select count(*) from public.orders) = 0);
select t.me('author'); select t.ok('доход автора: тест и оплата', (select sold = 2 and gross = 1000 from public.my_sales()));
reset role; set role service_role; select public.refund_order(:'o'); select public.refund_order(:'o'); select public.refund_order(:'m');
select t.me('buyer'); select t.ok('после возврата закрыто', t.files() = 2);
select t.me('author'); select t.ok('возврат убран из дохода', (select sold = 1 from public.my_sales()));
select t.me('buyer'); select public.delete_my_account();
reset role; select t.ok('аккаунт удалён, заказы остались без человека', not exists (select 1 from auth.users where id = t.id('buyer')) and (select count(*) = 2 and count(user_id) = 0 from public.orders));
select t.me('author'); select public.delete_my_account();
reset role; select t.ok('имя автора стёрто, купленный сериал остался', (select name = 'Автор удалён' from public.authors where id = t.id('author')) and (select count(*) from public.series) = 1);
select t.me('viewer'); select t.ok('купивший смотрит дальше', t.files() = 3);
reset role;
