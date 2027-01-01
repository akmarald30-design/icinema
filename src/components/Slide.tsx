import { useEventListener } from 'expo';
import { router } from 'expo-router';
import { useVideoPlayer, VideoView } from 'expo-video';
import { memo, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import type { Series, VideoFile } from '../data/series';
import { episodeCount } from '../logic';
import { useStore } from '../store';
import { DEEP, FONT, HOT, INK } from '../theme';
import { Icon, type IconName } from './Icon';
import { Scene } from './Scene';

const LINE_MS = 3400;
const DOUBLE_TAP_MS = 280;

type Props = { series: Series; active: boolean; width: number; height: number; onSeriesEnd: () => void };

export const Slide = memo(function Slide({ series, active, width, height, onSeriesEnd }: Props) {
  const store = useStore();
  const insets = useSafeAreaInsets();
  const episode = store.episodeOf(series);
  const total = episodeCount(series);
  const lines = series.episodes?.[episode - 1];
  const nextOpen = episode < total && store.can(series, episode + 1);

  const [paused, setPaused] = useState(false);
  const [finished, setFinished] = useState(false);
  const [time, setTime] = useState(0);
  const [progress, setProgress] = useState(0);
  const [burst, setBurst] = useState(0);
  const lastTap = useRef(0);
  const tapTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const running = active && !paused;
  const length = (lines?.length ?? 1) * LINE_MS + 400;

  const restart = () => {
    setTime(0);
    setProgress(0);
    setFinished(false);
    setPaused(false);
  };

  // Новая серия или возврат к слайду: начинаем сначала.
  const [shown, setShown] = useState(episode);
  if (shown !== episode) {
    setShown(episode);
    restart();
  }

  const finish = () => {
    if (episode < total) {
      if (nextOpen) return store.setEpisode(series.id, episode + 1);
      setFinished(true);
      setPaused(true);
      router.push({ pathname: '/paywall/[id]', params: { id: series.id } });
      return;
    }
    store.setEpisode(series.id, 1);
    restart();
    onSeriesEnd();
  };
  const finishRef = useRef(finish);
  useEffect(() => {
    finishRef.current = finish;
  });

  useEffect(() => {
    if (!running || !lines) return;
    let last = Date.now();
    const id = setInterval(() => {
      const now = Date.now();
      const passed = Math.min(300, now - last);
      last = now;
      setTime((t) => t + passed);
    }, 100);
    return () => clearInterval(id);
  }, [running, lines]);

  const over = !!lines && time >= length;
  useEffect(() => {
    if (over && running) finishRef.current();
  }, [over, running]);

  useEffect(() => {
    if (!burst) return;
    const id = setTimeout(() => setBurst(0), 700);
    return () => clearTimeout(id);
  }, [burst]);
  useEffect(() => () => clearTimeout(tapTimer.current), []);

  const tap = () => {
    const now = Date.now();
    clearTimeout(tapTimer.current);
    if (now - lastTap.current < DOUBLE_TAP_MS) {
      lastTap.current = 0;
      if (!store.liked.includes(series.id)) store.toggleLike(series.id);
      setBurst(now);
      return;
    }
    lastTap.current = now;
    tapTimer.current = setTimeout(() => (finished ? restart() : setPaused((p) => !p)), DOUBLE_TAP_MS);
  };

  const line = lines ? Math.min(lines.length - 1, Math.floor(time / LINE_MS)) : 0;
  const part = lines ? Math.min(1, time / length) : progress;
  const caption = lines ? lines[line] : series.captions?.[episode - 1]?.find(([from, to]) => time >= from * 1000 && time < to * 1000)?.[2];
  const liked = store.liked.includes(series.id);
  const saved = store.saved.includes(series.id);

  return (
    <View style={{ width, height, backgroundColor: DEEP, overflow: 'hidden' }}>
      {series.videos ? (
        <SlideVideo key={series.videos[episode - 1]} uri={series.videos[episode - 1]} running={running} muted={!store.sound} finished={finished} onProgress={(p, seconds) => {
            setProgress(p);
            setTime(seconds * 1000);
          }} onEnd={() => finishRef.current()} />
      ) : (
        <Scene id={series.id} episode={episode} line={line} focus={series.focus ?? [[50, 50]]} running={running} width={width} height={height} />
      )}
      <Pressable accessibilityRole="button" accessibilityLabel={paused ? 'Продолжить' : 'Пауза'} onPress={tap} style={[StyleSheet.absoluteFill, styles.center]}>
        {paused && active ? (
          <View style={styles.play}>
            <Icon name="play" size={38} color="#fff" filled />
          </View>
        ) : null}
        {burst ? <Icon name="heart" size={130} color={HOT} filled /> : null}
      </Pressable>

      <View style={[styles.top, { top: insets.top + 12 }]}>
        <Text style={styles.logo}>iCinema</Text>
        {series.videos ? <Round icon={store.sound ? 'sound' : 'mute'} label="Звук" on={store.sound} onPress={store.toggleSound} /> : null}
      </View>

      <View style={styles.bottom}>
        <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
          <Defs>
            <LinearGradient id={`shade-${series.id}`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={DEEP} stopOpacity={0} />
              <Stop offset="0.55" stopColor={DEEP} stopOpacity={0.9} />
              <Stop offset="1" stopColor={DEEP} />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill={`url(#shade-${series.id})`} />
        </Svg>
        <View style={styles.captionBox}>{caption ? <Text style={styles.caption}>{caption}</Text> : null}</View>
        <Text style={styles.title}>{series.name}</Text>
        <View style={styles.meta}>
          <Text style={styles.metaText}>{`Серия ${episode} из ${total}`}</Text>
          <Text style={styles.tag}>{episode <= series.free ? 'Бесплатно' : 'Открыта'}</Text>
        </View>
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${part * 100}%` }]} />
        </View>
        <Pressable accessibilityRole="button" onPress={finish} style={({ pressed }) => [styles.next, pressed && { opacity: 0.85 }]}>
          <Text style={styles.nextText}>{episode < total ? `Дальше: серия ${episode + 1}` : 'Следующий сериал'}</Text>
          <Icon name={episode < total ? (nextOpen ? 'next' : 'lock') : 'down'} size={20} color={INK} />
        </Pressable>
      </View>

      <View style={styles.rail}>
        <Round icon="heart" label="Нравится" on={liked} onPress={() => store.toggleLike(series.id)} />
        <Round
          icon="save"
          label="Сохранить"
          on={saved}
          onPress={() => {
            store.toggleSave(series.id);
            store.toast(saved ? 'Убрано из сохранённых' : 'Сохранено в «Моё»');
          }}
        />
        <Round icon="list" label="Все серии" onPress={() => router.push({ pathname: '/series/[id]', params: { id: series.id } })} />
        <Round icon="flag" label="Пожаловаться" onPress={() => router.push({ pathname: '/report/[id]', params: { id: series.id } })} />
      </View>
    </View>
  );
});

type VideoProps = { uri: VideoFile; running: boolean; muted: boolean; finished: boolean; onProgress: (part: number, seconds: number) => void; onEnd: () => void };

function SlideVideo({ uri, running, muted, finished, onProgress, onEnd }: VideoProps) {
  const player = useVideoPlayer(uri, (p) => {
    p.timeUpdateEventInterval = 0.2;
  });
  const ended = useRef(false);

  useEventListener(player, 'timeUpdate', ({ currentTime }) => {
    if (player.duration > 0 && Number.isFinite(player.duration)) onProgress(Math.min(1, currentTime / player.duration), currentTime);
  });
  useEventListener(player, 'playToEnd', () => {
    ended.current = true;
    onEnd();
  });

  useEffect(() => {
    player.muted = muted;
  }, [player, muted]);

  useEffect(() => {
    if (!running) return player.pause();
    if (ended.current && !finished) {
      ended.current = false;
      player.currentTime = 0;
    }
    player.play();
  }, [player, running, finished]);

  return <VideoView player={player} style={[StyleSheet.absoluteFill, { width: '100%', height: '100%' }]} contentFit="cover" nativeControls={false} />;
}

function Round({ icon, label, on, onPress }: { icon: IconName; label: string; on?: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: !!on }} onPress={onPress} style={[styles.round, on && { backgroundColor: HOT }]}>
      <Icon name={icon} color={on ? INK : '#fff'} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  play: { padding: 20, borderRadius: 44, backgroundColor: 'rgba(29,6,13,0.72)' },
  top: { position: 'absolute', left: 18, right: 12, minHeight: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', pointerEvents: 'box-none' },
  logo: { fontFamily: FONT.display, fontSize: 20, color: '#fff', textShadowColor: 'rgba(29,6,13,0.75)', textShadowRadius: 10 },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingTop: 90, paddingHorizontal: 18, paddingBottom: 16, pointerEvents: 'box-none' },
  captionBox: { minHeight: 70, alignItems: 'center', justifyContent: 'flex-end', marginBottom: 14, pointerEvents: 'none' },
  caption: { fontFamily: FONT.heavy, fontSize: 20, lineHeight: 27, color: '#fff', textAlign: 'center', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12, overflow: 'hidden', backgroundColor: 'rgba(29,6,13,0.78)' },
  title: { fontFamily: FONT.display, fontSize: 20, lineHeight: 26, color: '#fff' },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 6 },
  metaText: { fontFamily: FONT.regular, fontSize: 15, color: '#ffd9d6' },
  tag: { fontFamily: FONT.heavy, fontSize: 13, color: INK, backgroundColor: '#ffeeec', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 11, overflow: 'hidden' },
  track: { height: 4, borderRadius: 2, backgroundColor: '#7c4650', marginVertical: 12 },
  fill: { height: 4, borderRadius: 2, backgroundColor: HOT },
  next: { minHeight: 54, borderRadius: 16, backgroundColor: HOT, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  nextText: { fontFamily: FONT.heavy, fontSize: 17, color: INK },
  rail: { position: 'absolute', right: 12, bottom: 250, gap: 12 },
  round: { width: 50, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(29,6,13,0.72)' },
});
