import assert from 'node:assert/strict';
import { test } from 'node:test';

import { doorsFrom, keyAt, KEYS, KEY_SECONDS, secretOpen } from './data/keys.ts';
import { PRIZES, prizeOf } from './data/prizes.ts';
import { authorIncome, canWatch, clock, episodeCount, episodesText, linkEpisode, money, plansFor, priceWith, resumeEpisode, split } from './logic.ts';

const s = { id: 'a', name: '', genre: '', author: '', age: '', hook: '', about: '', free: 2, price: 500, videos: ['1', '2', '3', '4'] };
const none = { owned: [], sub: '' as const };

test('первые серии бесплатные, дальше нужна покупка или подписка', () => {
  assert.equal(canWatch(s, 2, none), true);
  assert.equal(canWatch(s, 3, none), false);
  assert.equal(canWatch(s, 3, { owned: ['a'], sub: '' }), true);
  assert.equal(canWatch(s, 3, { owned: ['b'], sub: '' }), false);
  assert.equal(canWatch(s, 4, { owned: [], sub: 'month' }), true);
});

test('номер серии из ссылки проверяется', () => {
  assert.equal(linkEpisode(s, '3'), 3);
  assert.equal(linkEpisode(s, '99'), 4);
  for (const bad of [undefined, '', '0', '-1', '1.5', 'abc']) assert.equal(linkEpisode(s, bad), null);
});

test('после отмены подписки просмотр возвращается к бесплатной серии', () => {
  assert.equal(resumeEpisode(s, 4, { owned: [], sub: 'half' }), 4);
  assert.equal(resumeEpisode(s, 4, none), 2);
  assert.equal(resumeEpisode(s, undefined, none), 1);
  assert.equal(resumeEpisode(s, 99, { owned: ['a'], sub: '' }), episodeCount(s));
});

test('доход делится 70/30 после комиссии магазина', () => {
  const r = split(500);
  assert.equal(r.fee, 75);
  assert.equal(Math.round(r.author * 10) / 10, 297.5);
  assert.equal(Math.round(r.fee + r.author + r.platform), 500);
});

test('суммы пишутся с пробелами между тысячами', () => {
  assert.equal(money(5994), '5\u00a0994\u00a0₸');
  assert.equal(money(1234567), '1\u00a0234\u00a0567\u00a0₸');
  assert.equal(money(50), '50\u00a0₸');
});

test('число серий склоняется по-русски', () => {
  const words = [1, 3, 5, 11, 21, 40, 112].map((n) => episodesText(n).replace('\u00a0', ' '));
  assert.deepEqual(words, ['1 серия', '3 серии', '5 серий', '11 серий', '21 серия', '40 серий', '112 серий']);
});

test('время пишется минутами и секундами', () => {
  assert.equal(clock(5.9), '0:05');
  assert.equal(clock(75), '1:15');
});

test('ключ виден несколько секунд и только пока не найден', () => {
  const k = KEYS[0];
  assert.equal(keyAt(k.series, k.episode, k.at, [])?.id, k.id);
  assert.equal(keyAt(k.series, k.episode, k.at + KEY_SECONDS, []), undefined);
  assert.equal(keyAt(k.series, k.episode, k.at, [k.id]), undefined);
  assert.equal(new Set(KEYS.map((x) => x.id)).size, 7);
  assert.equal(secretOpen(KEYS.map((x) => x.id)), true);
  assert.equal(secretOpen(KEYS.slice(1).map((x) => x.id)), false);
});

test('за дверями другие сериалы разных жанров', () => {
  const list = ['Драма', 'Драма', 'Мульт', 'Триллер', 'Комедия'].map((genre, i) => ({ ...s, id: `s${i}`, genre }));
  const doors = doorsFrom('s0', list, []);
  assert.equal(doors.length, 3);
  assert.equal(new Set(doors.map((d) => d.series.genre)).size, 3);
  assert.ok(doors.every((d) => d.series.id !== 's0'));
});

test('приз меняется каждый месяц и по кругу проходит все', () => {
  const year = [0, 1, 2, 3].map((m) => prizeOf(new Date(2027, m, 1)).id);
  assert.equal(new Set(year).size, PRIZES.length);
});

test('призовая скидка меняет только цену одного сериала', () => {
  assert.equal(priceWith(s, 50), 250);
  assert.equal(plansFor(s, 100)[0].button, 'Открыть в подарок');
  assert.equal(plansFor(s, 50)[1].price, plansFor(s)[1].price);
});

test('калькулятор автора считает 70% после комиссии', () => {
  assert.equal(Math.round(authorIncome(500, 100, 0.03)), 33950);
  assert.equal(Math.round(authorIncome(500, 100, 0.15)), 29750);
});

test('подарок открывает только одну серию', () => {
  const a = { owned: [], sub: '' as const, opened: ['a:3'] };
  assert.equal(canWatch(s, 3, a), true);
  assert.equal(canWatch(s, 4, a), false);
});
