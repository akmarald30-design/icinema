import type { Series } from './data/series';

/** Пока true, покупки, карта и модерация только имитируются. */
export const TEST_MODE = true;

export const STORE_FEE = 0.15;
/** Примерная комиссия банка на сайте. Точную скажет договор. */
export const WEB_FEE = 0.03;
export const AUTHOR_SHARE = 0.7;

export type Sub = '' | 'month' | 'half';
/** opened: отдельные серии, открытые подарком, в виде «сериал:серия». */
export type Access = { owned: string[]; sub: Sub; opened?: string[] };

export const episodeCount = (s: Series) => s.videos?.length ?? s.episodes?.length ?? 0;

/** «1 серия», «3 серии», «40 серий». */
export const episodesText = (n: number) => {
  const tens = n % 100;
  const ones = n % 10;
  const word = tens > 10 && tens < 20 ? 'серий' : ones === 1 ? 'серия' : ones > 1 && ones < 5 ? 'серии' : 'серий';
  return `${n}\u00a0${word}`;
};

/** 75 секунд → «1:15». */
export const clock = (seconds: number) => {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

export const canWatch = (s: Series, episode: number, a: Access) =>
  episode <= s.free || a.sub !== '' || a.owned.includes(s.id) || !!a.opened?.includes(`${s.id}:${episode}`);

/** Серия, с которой продолжать: сохранённая, но не дальше открытых. */
export const resumeEpisode = (s: Series, saved: number | undefined, a: Access) => {
  const episode = Math.min(Math.max(saved ?? 1, 1), episodeCount(s));
  return canWatch(s, episode, a) ? episode : Math.min(s.free, episodeCount(s));
};

/** Адрес, по которому приложение открывается в браузере. */
export const SITE = 'https://akmarald30-design.github.io/icinema/';
export const seriesLink = (id: string) => `${SITE}${id}/`;

export const inviteLink = (code: string) => `${SITE}?i=${code}`;

/** Номер серии из ссылки. Если его нет или он неправильный, возвращает null. */
export const linkEpisode = (s: Series, raw?: string) => {
  const n = Number(raw);
  return Number.isInteger(n) && n >= 1 ? Math.min(n, episodeCount(s)) : null;
};

/** Делим то, что осталось после комиссии магазина. Налоги и возвраты здесь не учтены. */
export const split = (gross: number) => {
  const fee = gross * STORE_FEE;
  const net = gross - fee;
  const author = net * AUTHOR_SHARE;
  return { gross, fee, author, platform: net - author };
};

/** Сколько получит автор до налогов, если сериал купят столько-то человек. */
export const authorIncome = (price: number, buyers: number, fee: number) => price * buyers * (1 - fee) * AUTHOR_SHARE;

export const money = (n: number) => `${String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '\u00a0')}\u00a0₸`;

export type Plan = { id: 'one' | 'month' | 'half'; name: string; note: string; price: string; period: string; button: string; terms: string };

/** Цена сериала с призовой скидкой. */
export const priceWith = (s: Series, coupon: number) => Math.round((s.price * (100 - coupon)) / 100);

export const plansFor = (s: Series, coupon = 0): Plan[] => [
  {
    id: 'one',
    name: 'Только этот сериал',
    note: coupon ? `Ваш приз. Обычная цена ${money(s.price)}` : `${episodesText(episodeCount(s))}, навсегда`,
    price: money(priceWith(s, coupon)),
    period: 'один раз',
    button: coupon === 100 ? 'Открыть в подарок' : `Купить за ${money(priceWith(s, coupon))}`,
    terms: coupon === 100 ? 'Платить не нужно.' : 'Платите один раз, без подписки.',
  },
  {
    id: 'month',
    name: 'Подписка на месяц',
    note: 'Все сериалы',
    price: money(1300),
    period: 'в месяц',
    button: `Подписаться за ${money(1300)}`,
    terms: 'Продлевается каждый месяц, пока не отмените. Отменить можно в любой момент.',
  },
  {
    id: 'half',
    name: 'Подписка на полгода',
    note: `${money(999)} в месяц, выгода 23%`,
    price: money(5994),
    period: 'за 6 месяцев',
    button: `Подписаться за ${money(5994)}`,
    terms: `${money(5994)} списывается сразу за 6 месяцев и продлевается, пока не отмените.`,
  },
];
