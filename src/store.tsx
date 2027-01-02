import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { DEMO_SERIES, MY_DEMO, type Series } from './data/series';
import { KEYS, keysFound } from './data/keys';
import type { Prize } from './data/prizes';
import { canWatch, resumeEpisode, type Plan, type Sub } from './logic';

const KEY = 'icinema-1';
const CLOCKS = 'icinema-clocks';

type Saved = {
  owned: string[];
  sub: Sub;
  liked: string[];
  saved: string[];
  hidden: string[];
  position: Record<string, number>;
  /** Найденные красные ключи. */
  keys: string[];
  /** Какой приз за ключи открыт и скидка, которую он дал, в процентах. */
  prize: string;
  coupon: number;
  /** Приглашения: мой код, кто пригласил меня, сколько серий в подарок осталось и какие уже открыты. */
  code: string;
  invitedBy: string;
  gifts: number;
  opened: string[];
  agreed: boolean;
  card: boolean;
  /** Тестовые покупки сериалов автора, в тенге. */
  sold: number;
};

const EMPTY: Saved = { owned: [], sub: '', liked: [], saved: [], hidden: [], position: {}, keys: [], prize: '', coupon: 0, code: '', invitedBy: '', gifts: 0, opened: [], agreed: false, card: false, sold: 0 };

/** Код приглашения. Когда появится сервер, коды будет выдавать он. */
const newCode = () => Math.random().toString(36).slice(2, 8).padEnd(6, '0');

const toggle = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

function useStoreValue() {
  const [state, setState] = useState<Saved>(EMPTY);
  const [ready, setReady] = useState(false);
  // Видео пока лежат только на телефоне, поэтому свои сериалы живут до закрытия приложения.
  const [mine, setMine] = useState<Series[]>([]);
  const [target, setTarget] = useState<string | null>(null);
  const [sound, setSound] = useState(true);
  const [message, setMessage] = useState('');
  /** Окошко, в котором сериал продолжается поверх других экранов. */
  const [mini, setMini] = useState<string | null>(null);
  /** Где остановились внутри серии, чтобы окошко и лента продолжали с одного места. */
  const clocks = useRef<Record<string, { episode: number; seconds: number }>>({});
  const written = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    Promise.all([AsyncStorage.getItem(KEY), AsyncStorage.getItem(CLOCKS)])
      .then(([raw, places]) => {
        const old: Saved = { ...EMPTY, ...(raw ? JSON.parse(raw) : null) };
        setState({ ...old, code: old.code || newCode() });
        if (places) clocks.current = JSON.parse(places);
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (ready) AsyncStorage.setItem(KEY, JSON.stringify(state)).catch(() => {});
  }, [ready, state]);

  const patch = useCallback((f: (s: Saved) => Partial<Saved>) => setState((s) => ({ ...s, ...f(s) })), []);

  const toast = useCallback((text: string) => {
    clearTimeout(timer.current);
    setMessage(text);
    timer.current = setTimeout(() => setMessage(''), 2600);
  }, []);

  const saveClock = useCallback((id: string, episode: number, seconds: number) => {
    clocks.current[id] = { episode, seconds };
    // Место в серии пишем в память телефона не чаще раза в 3 секунды.
    if (Date.now() - written.current < 3000) return;
    written.current = Date.now();
    AsyncStorage.setItem(CLOCKS, JSON.stringify(clocks.current)).catch(() => {});
  }, []);
  const clockOf = useCallback((id: string, episode: number) => {
    const c = clocks.current[id];
    return c && c.episode === episode ? c.seconds : 0;
  }, []);

  return useMemo(() => {
    const every = [...mine, ...DEMO_SERIES];
    return {
      ...state,
      ready,
      mine,
      target,
      sound,
      message,
      toast,
      setTarget,
      mini,
      setMini,
      saveClock,
      clockOf,
      catalog: every.filter((s) => s.status !== 'review' && !state.hidden.includes(s.author)),
      find: (id?: string) => every.find((s) => s.id === id),
      can: (s: Series, episode: number) => canWatch(s, episode, state),
      episodeOf: (s: Series) => resumeEpisode(s, state.position[s.id], state),
      setEpisode: (id: string, episode: number) => patch((s) => ({ position: { ...s.position, [id]: episode } })),
      toggleLike: (id: string) => patch((s) => ({ liked: toggle(s.liked, id) })),
      toggleSave: (id: string) => patch((s) => ({ saved: toggle(s.saved, id) })),
      toggleSound: () => setSound((v) => !v),
      takeKey: (id: string) => {
        if (state.keys.includes(id)) return;
        const keys = [...state.keys, id];
        patch(() => ({ keys }));
        const n = keysFound(keys);
        toast(n === KEYS.length ? 'Все ключи у вас! Приз ждёт в «Моё»' : `Красный ключ ваш: ${n} из ${KEYS.length}`);
      },
      openPrize: (prize: Prize) => patch(() => ({ prize: prize.id, coupon: prize.coupon ?? 0 })),
      acceptInvite: (from: string) => {
        if (state.invitedBy || from === state.code) return;
        patch((s) => ({ invitedBy: from, gifts: s.gifts + 1 }));
        toast('Серия в подарок ваша');
      },
      friendCame: () => {
        patch((s) => ({ gifts: s.gifts + 1 }));
        toast('Друг пришёл! Вам серия в подарок');
      },
      openGift: (id: string, episode: number) =>
        patch((s) => (s.gifts > 0 ? { gifts: s.gifts - 1, opened: [...new Set([...s.opened, `${id}:${episode}`])], position: { ...s.position, [id]: episode } } : {})),
      hide: (author: string) => patch((s) => ({ hidden: [...new Set([...s.hidden, author])] })),
      unhide: (author: string) => patch((s) => ({ hidden: s.hidden.filter((x) => x !== author) })),
      buy: (series: Series, plan: Plan['id'], episode: number) =>
        patch((s) => {
          const position = { ...s.position, [series.id]: episode };
          if (plan !== 'one') return { sub: plan, position };
          const own = series.id === MY_DEMO.id || !!series.status;
          // Скидка действует один раз. Доход автора считаем с полной цены.
          return { coupon: 0, owned: toggle(s.owned.filter((x) => x !== series.id), series.id), position, sold: s.sold + (own ? series.price : 0) };
        }),
      cancelSub: () => patch(() => ({ sub: '' })),
      agree: () => patch(() => ({ agreed: true })),
      setCard: (card: boolean) => patch(() => ({ card })),
      addSeries: (s: Series) => setMine((m) => [s, ...m]),
      approve: (id: string) => setMine((m) => m.map((s) => (s.id === id ? { ...s, status: 'live' } : s))),
      reset: () => {
        setState({ ...EMPTY, code: newCode() });
        clocks.current = {};
        AsyncStorage.removeItem(CLOCKS).catch(() => {});
        setMine([]);
        setTarget(null);
        setMini(null);
      },
    };
  }, [state, ready, mine, target, sound, message, toast, patch, mini, saveClock, clockOf]);
}

const Context = createContext<ReturnType<typeof useStoreValue> | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  return <Context.Provider value={useStoreValue()}>{children}</Context.Provider>;
}

export function useStore() {
  const value = useContext(Context);
  if (!value) throw new Error('useStore нужно вызывать внутри StoreProvider');
  return value;
}
