import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { NotFound } from '../../components/NotFound';
import { Poster } from '../../components/Poster';
import { Shade } from '../../components/Shade';
import { Button, LinkButton, Txt } from '../../components/ui';
import { episodeCount, episodesText, linkEpisode } from '../../logic';
import { useStore } from '../../store';
import { DEEP, FONT } from '../../theme';

/** Сюда приходят по ссылке на сериал, например из Instagram: /s/sintel или /s/sintel?e=3 */
export default function SeriesLink() {
  const { id, e } = useLocalSearchParams<{ id: string; e?: string }>();
  const store = useStore();
  const insets = useSafeAreaInsets();
  const series = store.find(id);
  if (!series) return <NotFound />;

  const total = episodeCount(series);
  const first = linkEpisode(series, e) ?? store.episodeOf(series);
  // Начало часто уже видели в Instagram, поэтому предлагаем и первую серию, и продолжение.
  const other = first === 1 ? Math.min(series.free + 1, total) : 1;
  const open = (episode: number) => {
    if (!store.can(series, episode)) return router.push({ pathname: '/paywall/[id]', params: { id: series.id, episode: String(episode) } });
    store.setEpisode(series.id, episode);
    store.setTarget(series.id);
    router.push('/feed');
  };

  return (
    <View style={{ flex: 1, backgroundColor: DEEP }}>
      <Poster series={series} style={[StyleSheet.absoluteFill, { aspectRatio: undefined, height: '100%', borderRadius: 0 }]} />
      <View style={{ height: 120 }}>
        <Shade color={DEEP} stops={[[0, 0.55], [1, 0]]} />
      </View>
      <Text style={[styles.logo, { top: insets.top + 18 }]}>iCinema</Text>
      <View style={{ flex: 1 }} />
      {/* Затемнение идёт за текстом, поэтому он читается и на маленьком телефоне. */}
      <View style={{ gap: 10, padding: 22, paddingTop: 90, paddingBottom: insets.bottom + 22 }}>
        <Shade color={DEEP} stops={[[0, 0], [0.24, 0.72], [0.5, 0.93], [1, 1]]} />
        <Txt kind="title" style={{ fontSize: 30, lineHeight: 36 }}>{series.name}</Txt>
        <Txt>{series.hook}</Txt>
        <Txt kind="small" muted>{`${series.genre}, ${series.age}. ${episodesText(total)}, ${store.can(series, total) ? 'все открыты' : `первые ${series.free} бесплатно`}`}</Txt>
        <View style={{ height: 4 }} />
        <Button label={first === 1 ? 'Смотреть с начала' : `Смотреть серию ${first}`} icon="play" onPress={() => open(first)} />
        {other === first ? null : <LinkButton label={other === 1 ? 'Начать с первой серии' : `Начало уже видели? Серия ${other}`} onPress={() => open(other)} />}
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Small label="Все сериалы" onPress={() => router.push('/catalog')} />
          <Small label="Стань автором" onPress={() => router.push('/authors')} />
        </View>
      </View>
    </View>
  );
}

function Small({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.small, { opacity: pressed ? 0.75 : 1 }]}>
      <Txt kind="bold">{label}</Txt>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  logo: { position: 'absolute', left: 22, fontFamily: FONT.display, fontSize: 26, color: '#fff' },
  small: { flex: 1, minHeight: 50, borderRadius: 16, borderWidth: 2, borderColor: '#ffeeec80', alignItems: 'center', justifyContent: 'center' },
});
