import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, View } from 'react-native';

import { close } from '../../close';
import { Icon } from '../../components/Icon';
import { NotFound } from '../../components/NotFound';
import { Poster } from '../../components/Poster';
import { Button, LinkButton, Screen, Txt } from '../../components/ui';
import { episodeCount, episodesText } from '../../logic';
import { shareSeries } from '../../share';
import { useStore } from '../../store';
import { HOT, INK } from '../../theme';

export default function SeriesPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const store = useStore();
  const series = store.find(id);
  if (!series) return <NotFound />;
  const total = episodeCount(series);
  const current = store.episodeOf(series);
  const pay = (episode = series.free + 1) => router.push({ pathname: '/paywall/[id]', params: { id: series.id, episode: String(episode) } });
  const watch = (episode: number) => {
    store.setEpisode(series.id, episode);
    store.setTarget(series.id);
    router.dismissTo('/feed');
  };

  return (
    <Screen mode="viewer" modal>
      <View style={{ flexDirection: 'row', gap: 16, alignItems: 'center' }}>
        <Poster series={series} style={{ width: 110 }} />
        <View style={{ flex: 1, gap: 6 }}>
          <Txt kind="title" style={{ fontSize: 22, lineHeight: 28 }}>{series.name}</Txt>
          <Txt muted>{series.author}</Txt>
          <Txt muted>{`${series.genre}, ${series.age}`}</Txt>
        </View>
      </View>
      <Txt>{series.about}</Txt>
      {series.credit ? <Txt kind="small" muted>{series.credit}</Txt> : null}
      <Button label={current > 1 ? `Продолжить: серия ${current}` : 'Смотреть'} icon="play" onPress={() => watch(current)} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <Txt kind="heading">{episodesText(total)}</Txt>
        <Txt kind="small" muted>{store.can(series, total) ? 'Все открыты' : `Первые ${series.free} бесплатно`}</Txt>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {Array.from({ length: total }, (_, i) => i + 1).map((n) => {
          const open = store.can(series, n);
          const on = n === current;
          return (
            <Pressable
              key={n}
              accessibilityRole="button"
              accessibilityLabel={`Серия ${n}${open ? '' : ', платная'}`}
              onPress={() => (open ? watch(n) : pay(n))}
              style={{ flexGrow: 1, flexBasis: 58, maxWidth: 80, height: 50, borderRadius: 14, flexDirection: 'row', gap: 4, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? HOT : '#4a1825' }}>
              <Txt kind="bold" style={on && { color: INK }}>{n}</Txt>
              {open ? null : <Icon name="lock" size={14} color="#ffeeec" />}
            </Pressable>
          );
        })}
      </View>
      {store.can(series, total) ? null : <LinkButton label="Открыть все серии" onPress={() => pay()} />}
      {series.status ? null : <LinkButton label="Поделиться сериалом" onPress={() => shareSeries(series.id, store.toast)} />}
      <LinkButton label="Закрыть" onPress={close} />
    </Screen>
  );
}
