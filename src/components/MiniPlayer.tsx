import { router, usePathname } from 'expo-router';
import { VideoView } from 'expo-video';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, PanResponder, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { openPlayer } from '../close';
import type { Series } from '../data/series';
import { episodeCount } from '../logic';
import { useStore } from '../store';
import { DEEP, HOT } from '../theme';
import { Icon, type IconName } from './Icon';
import { useEpisodePlayer } from './useEpisodePlayer';

const PAGES = ['/catalog', '/mine'];

/** Окошко поверх каталога: сериал продолжается, пока человек ищет, что смотреть дальше. */
export function MiniPlayer() {
  const { mini, setMini, find } = useStore();
  const path = usePathname();
  const series = mini ? find(mini) : undefined;
  const here = PAGES.includes(path) || path.startsWith('/series/');

  useEffect(() => {
    if (path === '/feed') setMini(null);
  }, [path, setMini]);

  return series?.videos && here ? <Window series={series} /> : null;
}

function Window({ series }: { series: Series }) {
  const store = useStore();
  const insets = useSafeAreaInsets();
  const episode = store.episodeOf(series);
  const [playing, setPlaying] = useState(true);
  const [part, setPart] = useState(0);
  const [place] = useState(() => new Animated.ValueXY());

  const player = useEpisodePlayer({
    series,
    episode,
    running: playing,
    onTime: (seconds, duration) => setPart(Math.min(1, seconds / duration)),
    onEnd: () => {
      if (episode < episodeCount(series) && store.can(series, episode + 1)) return store.setEpisode(series.id, episode + 1);
      store.setMini(null);
      router.push({ pathname: episode < episodeCount(series) ? '/paywall/[id]' : '/doors/[id]', params: { id: series.id } });
    },
  });

  // Конец перетаскивания браузер считает ещё и нажатием, его пропускаем.
  const dragged = useRef(0);
  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) + Math.abs(g.dy) > 6,
        onMoveShouldSetPanResponderCapture: (_, g) => Math.abs(g.dx) + Math.abs(g.dy) > 6,
        onPanResponderGrant: () => place.extractOffset(),
        onPanResponderMove: (_, g) => place.setValue({ x: g.dx, y: g.dy }),
        onPanResponderRelease: () => {
          place.flattenOffset();
          dragged.current = Date.now();
        },
        onPanResponderTerminate: () => place.flattenOffset(),
      }),
    [place],
  );

  const open = () => {
    if (Date.now() - dragged.current < 300) return;
    store.setTarget(series.id);
    openPlayer();
  };

  return (
    <Animated.View {...pan.panHandlers} style={[styles.window, { bottom: insets.bottom + 78, transform: place.getTranslateTransform() }]}>
      <VideoView player={player} style={[StyleSheet.absoluteFill, { width: '100%', height: '100%' }]} contentFit="cover" nativeControls={false} allowsPictureInPicture startsPictureInPictureAutomatically />
      <Pressable accessibilityRole="button" accessibilityLabel={`Развернуть: ${series.name}, серия ${episode}`} onPress={open} style={StyleSheet.absoluteFill} />
      <View style={styles.buttons}>
        <Small icon={playing ? 'pause' : 'play'} label={playing ? 'Пауза в окошке' : 'Продолжить в окошке'} onPress={() => setPlaying((p) => !p)} />
        <Small icon="close" label="Закрыть окошко" onPress={() => store.setMini(null)} />
      </View>
      <View style={[styles.line, { width: `${part * 100}%` }]} />
    </Animated.View>
  );
}

function Small({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={styles.small}>
      <View style={styles.dot}>
        <Icon name={icon} size={18} color="#fff" filled={icon === 'play'} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  window: { position: 'absolute', right: 14, width: 122, height: 216, borderRadius: 18, overflow: 'hidden', backgroundColor: DEEP, boxShadow: '0 8px 24px rgba(0,0,0,0.5)' },
  buttons: { position: 'absolute', top: 0, left: 0, right: 0, flexDirection: 'row', justifyContent: 'space-between', pointerEvents: 'box-none' },
  small: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(29,6,13,0.72)' },
  line: { position: 'absolute', left: 0, bottom: 0, height: 4, backgroundColor: HOT },
});
