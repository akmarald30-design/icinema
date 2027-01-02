import { router } from 'expo-router';
import { useVideoPlayer, VideoView } from 'expo-video';
import { memo, useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import { ActivityIndicator, Animated, Platform, Pressable, StyleSheet, Text, View, type GestureResponderEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import type { Series, VideoFile } from '../data/series';
import { keyAt } from '../data/keys';
import { episodeCount } from '../logic';
import { useStore } from '../store';
import { DEEP, FONT, HOT, INK } from '../theme';
import { FloatingKey } from './FloatingKey';
import { Icon, type IconName } from './Icon';
import { Scene } from './Scene';
import { Scrubber } from './Scrubber';
import { source, useEpisodePlayer } from './useEpisodePlayer';

const LINE_MS = 3400;
const DOUBLE_TAP_MS = 260;
const STEP = 10;

type Props = { series: Series; active: boolean; awake: boolean; width: number; height: number };
type Seekable = { seek: (seconds: number) => void };

export const Slide = memo(function Slide({ series, active, awake, width, height }: Props) {
  const store = useStore();
  const insets = useSafeAreaInsets();
  const episode = store.episodeOf(series);
  const total = episodeCount(series);
  const lines = series.episodes?.[episode - 1];
  const nextOpen = episode < total && store.can(series, episode + 1);

  const [paused, setPaused] = useState(false);
  const [finished, setFinished] = useState(false);
  const [time, setTime] = useState(0);
  const [videoLength, setVideoLength] = useState(0);
  const [scrubbing, setScrubbing] = useState(false);
  const [flash, setFlash] = useState<{ icon: IconName; side: 'left' | 'center' | 'right'; key: number } | null>(null);
  // info: название и кнопки; controls: ещё и пауза с перемоткой; clean: только видео.
  const [ui, setUi] = useState<'info' | 'controls' | 'clean'>('info');
  const [fade] = useState(() => new Animated.Value(1));
  const video = useRef<Seekable>(null);
  const lastTap = useRef(0);
  const tapTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // Видео при выходе из приложения продолжает играть в окошке, рисованная сцена останавливается.
  const running = active && !paused && !scrubbing && (awake || !!series.videos);
  const length = lines ? (lines.length * LINE_MS + 400) / 1000 : videoLength;
  const visible = ui !== 'clean' || paused || scrubbing;

  // Видео должно идти, но время стоит: сначала показываем, что серия загружается, потом предлагаем повторить.
  const [stall, setStall] = useState<'' | 'wait' | 'fail'>('');
  const [attempt, setAttempt] = useState(0);
  const watching = running && awake && !!series.videos;
  const [beat, setBeat] = useState('');
  const pulse = `${episode} ${attempt} ${watching} ${time}`;
  if (beat !== pulse) {
    setBeat(pulse);
    setStall('');
  }
  useEffect(() => {
    if (!watching) return;
    const wait = setTimeout(() => setStall('wait'), 900);
    const fail = setTimeout(() => setStall('fail'), 12000);
    return () => {
      clearTimeout(wait);
      clearTimeout(fail);
    };
  }, [watching, pulse]);
  const key = active ? keyAt(series.id, episode, time, store.keys) : undefined;
  const upcoming = active && nextOpen && length > 0 && time > Math.min(8, length * 0.4) ? series.videos?.[episode] : undefined;

  const seek = (seconds: number) => {
    const to = Math.min(Math.max(0, seconds), Math.max(0, length - 0.2));
    setTime(to);
    setFinished(false);
    if (series.videos) store.saveClock(series.id, episode, to);
    video.current?.seek(to);
  };

  const [shown, setShown] = useState({ episode, active });
  if (shown.episode !== episode || shown.active !== active) {
    if (shown.episode !== episode) {
      setTime(0);
      setFinished(false);
      setPaused(false);
    }
    setShown({ episode, active });
    setUi('info');
  }

  useEffect(() => {
    if (!running || ui === 'clean') return;
    const id = setTimeout(() => setUi('clean'), 4000);
    return () => clearTimeout(id);
  }, [running, ui, episode, time > 0 && flash?.key]);

  useEffect(() => {
    Animated.timing(fade, { toValue: visible ? 1 : 0, duration: 220, useNativeDriver: Platform.OS !== 'web' }).start();
  }, [fade, visible]);

  const finish = () => {
    if (episode < total) {
      if (nextOpen) return store.setEpisode(series.id, episode + 1);
      setFinished(true);
      setPaused(true);
      router.push({ pathname: '/paywall/[id]', params: { id: series.id } });
      return;
    }
    store.setEpisode(series.id, 1);
    seek(0);
    setPaused(true);
    router.push({ pathname: '/doors/[id]', params: { id: series.id } });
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
      const passed = Math.min(300, now - last) / 1000;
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
    if (!flash) return;
    const id = setTimeout(() => setFlash(null), 600);
    return () => clearTimeout(id);
  }, [flash]);
  useEffect(() => () => clearTimeout(tapTimer.current), []);

  const toggle = () => {
    if (paused && finished) seek(0);
    setPaused((p) => !p);
    setUi('controls');
  };
  const jump = (by: number) => {
    seek(time + by);
    setFlash({ icon: by < 0 ? 'back10' : 'fwd10', side: by < 0 ? 'left' : 'right', key: Date.now() });
  };

  const tap = (e: GestureResponderEvent) => {
    const now = Date.now();
    const x = e.nativeEvent.pageX;
    clearTimeout(tapTimer.current);
    if (now - lastTap.current < DOUBLE_TAP_MS) {
      lastTap.current = 0;
      if (x < width / 3) return jump(-STEP);
      if (x > (width * 2) / 3) return jump(STEP);
      if (!store.liked.includes(series.id)) store.toggleLike(series.id);
      setFlash({ icon: 'heart', side: 'center', key: now });
      return;
    }
    lastTap.current = now;
    tapTimer.current = setTimeout(() => setUi((u) => (u === 'controls' ? 'clean' : 'controls')), DOUBLE_TAP_MS);
  };

  const line = lines ? Math.min(lines.length - 1, Math.floor((time * 1000) / LINE_MS)) : 0;
  const caption = lines ? lines[line] : series.captions?.[episode - 1]?.find(([from, to]) => time >= from && time < to)?.[2];
  const liked = store.liked.includes(series.id);
  const saved = store.saved.includes(series.id);
  // Через свойство, а не через style: иначе в браузере прозрачный слой перехватывает нажатия.
  const touch = visible ? 'box-none' : 'none';

  return (
    <View style={{ width, height, backgroundColor: DEEP, overflow: 'hidden' }}>
      {series.videos ? (
        <SlideVideo
          key={attempt}
          ref={video}
          series={series}
          episode={episode}
          running={running}
          active={active}
          onTime={(seconds, duration) => {
            setTime(seconds);
            setVideoLength(duration);
          }}
          onEnd={() => finishRef.current()}
          onError={() => setStall('fail')}
        />
      ) : (
        <Scene id={series.id} episode={episode} line={line} focus={series.focus ?? [[50, 50]]} running={running} width={width} height={height} />
      )}
      {upcoming ? <Preload key={episode} uri={upcoming} /> : null}
      <Pressable accessibilityRole="button" accessibilityLabel="Показать кнопки" onPress={tap} style={StyleSheet.absoluteFill} />

      <Animated.View pointerEvents={touch} style={[StyleSheet.absoluteFill, { opacity: fade }]}>
        <View style={styles.shade}>
          <Svg width="100%" height="100%">
            <Defs>
              <LinearGradient id={`shade-${series.id}`} x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={DEEP} stopOpacity={0} />
                <Stop offset="1" stopColor={DEEP} stopOpacity={0.94} />
              </LinearGradient>
            </Defs>
            <Rect width="100%" height="100%" fill={`url(#shade-${series.id})`} />
          </Svg>
        </View>
        <View style={[styles.top, { top: insets.top + 12 }]}>
          <Text style={[styles.logo, { marginLeft: 50 }]}>iCinema</Text>
          {series.videos ? <Round icon={store.sound ? 'sound' : 'mute'} label="Звук" onPress={store.toggleSound} /> : null}
        </View>
        {ui === 'controls' || paused ? (
          <View style={styles.controls}>
            <Round icon="back10" label="Назад на 10 секунд" onPress={() => jump(-STEP)} />
            <Pressable accessibilityRole="button" accessibilityLabel={paused ? 'Продолжить' : 'Пауза'} onPress={toggle} style={styles.play}>
              <Icon name={paused ? 'play' : 'pause'} size={36} color={INK} filled={paused} />
            </Pressable>
            <Round icon="fwd10" label="Вперёд на 10 секунд" onPress={() => jump(STEP)} />
          </View>
        ) : null}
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
          {series.videos ? (
            <Round
              icon="shrink"
              label="Свернуть в окошко"
              onPress={() => {
                store.setMini(series.id);
                router.navigate('/catalog');
              }}
            />
          ) : null}
          <Round icon="flag" label="Пожаловаться" onPress={() => router.push({ pathname: '/report/[id]', params: { id: series.id } })} />
        </View>
      </Animated.View>

      {/* «Назад» не исчезает вместе с остальными кнопками. */}
      <View style={{ position: 'absolute', left: 10, top: insets.top + 12 }}>
        <Round icon="prev" label="Назад в каталог" onPress={() => router.navigate('/catalog')} />
      </View>

      <View style={styles.bottom}>
        {caption ? <Text style={styles.caption}>{caption}</Text> : null}
        <Animated.View pointerEvents={touch} style={{ gap: 10, opacity: fade }}>
          <View>
            <Text style={styles.title}>{series.name}</Text>
            <Text style={styles.metaText}>{`${series.genre}, ${series.age}. ${episode <= series.free ? 'Бесплатная серия' : 'Серия открыта'}`}</Text>
          </View>
          <View style={styles.row}>
            <Pressable accessibilityRole="button" accessibilityLabel={`Серия ${episode} из ${total}. Все серии`} onPress={() => router.push({ pathname: '/series/[id]', params: { id: series.id } })} style={({ pressed }) => [styles.episodes, pressed && { opacity: 0.8 }]}>
              <Icon name="list" size={20} color="#fff" />
              <Text style={styles.episodesText}>{`Серия ${episode} из ${total}`}</Text>
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel={episode < total ? `Дальше: серия ${episode + 1}` : 'Следующий сериал'} onPress={finish} style={({ pressed }) => [styles.next, pressed && { opacity: 0.85 }]}>
              <Text style={styles.nextText}>Дальше</Text>
              <Icon name={episode < total ? (nextOpen ? 'next' : 'lock') : 'down'} size={18} color={INK} />
            </Pressable>
          </View>
        </Animated.View>
        <Scrubber time={time} duration={length} expanded={visible} onSeek={seek} onScrub={setScrubbing} />
      </View>

      {stall === 'wait' ? (
        <View style={[StyleSheet.absoluteFill, styles.center, { pointerEvents: 'none' }]}>
          <ActivityIndicator accessibilityLabel="Серия загружается" size="large" color="#ffeeec" />
        </View>
      ) : null}
      {stall === 'fail' ? (
        <View style={[StyleSheet.absoluteFill, styles.center, { pointerEvents: 'box-none' }]}>
          <View style={styles.trouble}>
            <Text style={styles.troubleText}>Серия не загрузилась. Проверьте интернет.</Text>
            <Pressable accessibilityRole="button" onPress={() => setAttempt((n) => n + 1)} style={({ pressed }) => [styles.next, { justifyContent: 'center' }, pressed && { opacity: 0.85 }]}>
              <Text style={styles.nextText}>Повторить</Text>
            </Pressable>
          </View>
        </View>
      ) : null}
      {key ? <FloatingKey key={key.id} x={key.x} y={key.y} onPress={() => store.takeKey(key.id)} /> : null}

      {flash ? (
        <View style={[StyleSheet.absoluteFill, styles.flash, { alignItems: flash.side === 'left' ? 'flex-start' : flash.side === 'right' ? 'flex-end' : 'center' }]}>
          <Icon name={flash.icon} size={flash.icon === 'heart' ? 130 : 64} color={flash.icon === 'heart' ? HOT : '#fff'} filled={flash.icon === 'heart'} />
        </View>
      ) : null}
    </View>
  );
});

type VideoProps = { ref: Ref<Seekable>; series: Series; episode: number; running: boolean; active: boolean; onTime: (seconds: number, duration: number) => void; onEnd: () => void; onError: () => void };

/** Заранее загружает следующую серию, чтобы она началась без паузы. */
function Preload({ uri }: { uri: VideoFile }) {
  const player = useVideoPlayer(source(uri), (p) => {
    p.muted = true;
  });
  // В браузере видео загружается, только когда есть его окно. Держим его за краем экрана.
  return Platform.OS === 'web' ? <VideoView player={player} nativeControls={false} style={{ position: 'absolute', left: -999, top: -999, width: 2, height: 2 }} /> : null;
}

function SlideVideo({ ref, active, ...options }: VideoProps) {
  const player = useEpisodePlayer(options);
  useImperativeHandle(
    ref,
    () => ({
      seek: (seconds) => {
        player.currentTime = seconds;
      },
    }),
    [player],
  );
  return <VideoView player={player} style={[StyleSheet.absoluteFill, { width: '100%', height: '100%' }]} contentFit="cover" nativeControls={false} allowsPictureInPicture={active} startsPictureInPictureAutomatically={active} />;
}

function Round({ icon, label, on, onPress }: { icon: IconName; label: string; on?: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: !!on }} onPress={onPress} style={[styles.round, on && { backgroundColor: HOT }]}>
      <Icon name={icon} color={on ? INK : '#fff'} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  shade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 320, pointerEvents: 'none' },
  top: { position: 'absolute', left: 18, right: 12, minHeight: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', pointerEvents: 'box-none' },
  logo: { fontFamily: FONT.display, fontSize: 20, color: '#fff', textShadowColor: 'rgba(29,6,13,0.75)', textShadowRadius: 10 },
  controls: { position: 'absolute', left: 0, right: 0, top: '38%', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 22, pointerEvents: 'box-none' },
  play: { width: 76, height: 76, borderRadius: 38, alignItems: 'center', justifyContent: 'center', backgroundColor: '#ffeeec' },
  bottom: { position: 'absolute', left: 18, right: 18, bottom: 6, pointerEvents: 'box-none' },
  caption: { alignSelf: 'center', marginBottom: 14, maxWidth: '86%', fontFamily: FONT.heavy, fontSize: 19, lineHeight: 26, color: '#fff', textAlign: 'center', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12, overflow: 'hidden', backgroundColor: 'rgba(29,6,13,0.72)', pointerEvents: 'none' },
  title: { fontFamily: FONT.display, fontSize: 20, lineHeight: 26, color: '#fff' },
  metaText: { fontFamily: FONT.regular, fontSize: 14, lineHeight: 20, color: '#ffd9d6' },
  row: { flexDirection: 'row', gap: 10 },
  episodes: { flex: 1, height: 46, paddingHorizontal: 14, borderRadius: 14, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: 'rgba(255,238,236,0.2)' },
  episodesText: { fontFamily: FONT.bold, fontSize: 16, color: '#fff' },
  next: { height: 46, paddingHorizontal: 18, borderRadius: 14, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: HOT },
  nextText: { fontFamily: FONT.heavy, fontSize: 16, color: INK },
  rail: { position: 'absolute', right: 12, bottom: 215, gap: 12 },
  round: { width: 50, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(29,6,13,0.62)' },
  center: { alignItems: 'center', justifyContent: 'center' },
  trouble: { maxWidth: 280, padding: 20, gap: 14, borderRadius: 22, backgroundColor: 'rgba(29,6,13,0.92)' },
  troubleText: { fontFamily: FONT.bold, fontSize: 17, lineHeight: 24, color: '#fff', textAlign: 'center' },
  flash: { justifyContent: 'center', paddingHorizontal: 40, pointerEvents: 'none' },
});
