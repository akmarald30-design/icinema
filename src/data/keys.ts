import type { Series } from './series';

/** Где спрятан красный ключ: сериал, серия, секунда появления и место на экране в процентах. */
export type RedKey = { id: string; series: string; episode: number; at: number; x: number; y: number; hint: string };

/** Сколько секунд ключ виден. */
export const KEY_SECONDS = 4;

// Все ключи лежат в бесплатных сериях: чтобы открыть тайный фильм, платить не нужно.
export const KEYS: RedKey[] = [
  { id: 'k1', series: 'sintel', episode: 1, at: 5, x: 24, y: 30, hint: 'Там, где холодно и метёт снег' },
  { id: 'k2', series: 'steel', episode: 1, at: 7, x: 58, y: 22, hint: 'На мосту, где двое расстались' },
  { id: 'k3', series: 'steppe', episode: 2, at: 5, x: 20, y: 26, hint: 'Рядом с письмом, которое ещё не высохло' },
  { id: 'k4', series: 'window', episode: 1, at: 4, x: 62, y: 28, hint: 'Напротив окна, где никто не живёт' },
  { id: 'k5', series: 'cat', episode: 2, at: 5, x: 26, y: 24, hint: 'Возле коробки, которая чихнула' },
  { id: 'k6', series: 'bus', episode: 1, at: 6, x: 60, y: 20, hint: 'В автобусе, где пассажиров двое' },
  { id: 'k7', series: 'steel', episode: 2, at: 9, x: 22, y: 34, hint: 'В мире роботов, сорок лет спустя' },
];

/** Ключ, который нужно показать прямо сейчас. */
export const keyAt = (series: string, episode: number, time: number, found: string[]) =>
  KEYS.find((k) => k.series === series && k.episode === episode && time >= k.at && time < k.at + KEY_SECONDS && !found.includes(k.id));

export const keysFound = (found: string[]) => KEYS.filter((k) => found.includes(k.id)).length;
export const secretOpen = (found: string[]) => keysFound(found) === KEYS.length;

const DOORS: Record<string, string> = { Драма: 'До слёз', Триллер: 'Страшнее', Фэнтези: 'Волшебнее', Фантастика: 'В будущее', Мульт: 'Добрее', Комедия: 'Смешнее' };

/** Три двери после финала: разные жанры, сначала те сериалы, где остались ключи. */
export const doorsFrom = (current: string, catalog: Series[], found: string[]) => {
  const left = (s: Series) => KEYS.filter((k) => k.series === s.id && !found.includes(k.id)).length;
  const genre = catalog.find((s) => s.id === current)?.genre;
  const seen = new Set<string>();
  return catalog
    .filter((s) => s.id !== current)
    .sort((a, b) => Number(left(b) > 0) - Number(left(a) > 0) || Number(a.genre === genre) - Number(b.genre === genre))
    .filter((s) => !seen.has(s.genre) && seen.add(s.genre))
    .slice(0, 3)
    .map((series) => ({ series, label: DOORS[series.genre] ?? series.genre }));
};
