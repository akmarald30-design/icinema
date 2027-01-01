import { useEventListener } from 'expo';
import { useVideoPlayer } from 'expo-video';
import { useEffect, useRef } from 'react';
import { AppState, Platform } from 'react-native';

import type { Series } from '../data/series';
import { useStore } from '../store';

type Options = { series: Series; episode: number; running: boolean; onTime: (seconds: number, duration: number) => void; onEnd: () => void };

/** Плеер одной серии. Запоминает секунду, чтобы лента и окошко продолжали друг за другом. */
export function useEpisodePlayer({ series, episode, running, onTime, onEnd }: Options) {
  const { sound, clockOf, saveClock } = useStore();
  const uri = series.videos![episode - 1];
  const player = useVideoPlayer(uri, (p) => {
    p.timeUpdateEventInterval = 0.25;
  });
  const loaded = useRef(false);
  const last = useRef(-1);

  const sync = () => {
    const saved = clockOf(series.id, episode);
    if (Math.abs(player.currentTime - saved) > 1.5) player.currentTime = saved;
  };

  useEffect(() => {
    loaded.current = false;
  }, [player, uri]);
  const start = () => {
    loaded.current = true;
    sync();
    if (running) player.play();
    else player.pause();
  };
  useEventListener(player, 'statusChange', ({ status }) => {
    if (status === 'readyToPlay') start();
  });
  useEventListener(player, 'timeUpdate', ({ currentTime }) => {
    if (!(player.duration > 0) || !Number.isFinite(player.duration)) return;
    // В браузере при смене серии statusChange не приходит, поэтому ловим готовность здесь.
    if (!loaded.current) return start();
    if (!running) return;
    // Браузер иногда ставит видео на паузу сразу после смены серии: запускаем снова.
    if (Platform.OS === 'web' && currentTime === last.current && currentTime < player.duration - 0.3) player.play();
    last.current = currentTime;
    saveClock(series.id, episode, currentTime);
    onTime(currentTime, player.duration);
  });
  useEventListener(player, 'playToEnd', () => {
    saveClock(series.id, episode, 0);
    onEnd();
  });

  useEffect(() => {
    player.muted = !sound;
  }, [player, sound]);

  const syncRef = useRef(sync);
  useEffect(() => {
    syncRef.current = sync;
  });
  useEffect(() => {
    if (!running) return player.pause();
    if (loaded.current) syncRef.current();
    player.play();
    // Пока приложение было свёрнуто без окошка, система могла остановить видео.
    const sub = AppState.addEventListener('change', (s) => s === 'active' && player.play());
    return () => sub.remove();
  }, [player, running, uri]);

  return player;
}
