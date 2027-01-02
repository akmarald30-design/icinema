-- Приглашения и серии в подарок.
insert into auth.users select t.id(x) from unnest(array['host', 'friend']) x;
select t.me('host'); select code as c from public.my_invite() \gset
select t.no('сам себя не пригласишь', format('select public.use_invite(%L)', :'c'), 'own_code');
select t.no('без подарка платная серия закрыта', format('select public.open_gift(%L, 3)', :'s'), 'no_gifts');
select t.no('подарки себе не вписать', $$update public.invites set gifts = 99$$, 'permission denied');
select t.me('friend', true); select t.no('без входа приглашение не засчитать', format('select public.use_invite(%L)', :'c'), 'login_required');
select t.me('friend'); select public.use_invite(:'c');
select t.no('второй раз подарок не взять', format('select public.use_invite(%L)', :'c'), 'already_invited');
select t.ok('друг получил серию', (select gifts = 1 from public.invites));
select public.open_gift(:'s', 3);
select t.ok('подарок открыл серию и потрачен', t.files() = 3 and (select gifts = 0 from public.invites));
select t.me('host'); select t.ok('пригласивший тоже получил серию', (select gifts = 1 from public.invites) and t.files() = 2);
reset role;
