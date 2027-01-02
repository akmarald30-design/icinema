import { router } from 'expo-router';
import { View } from 'react-native';

import type { Series } from '../data/series';
import { useStore } from '../store';
import { INK } from '../theme';
import { Poster } from './Poster';
import { Shade } from './Shade';
import { Button, Txt } from './ui';

/** Большая премьера вверху каталога. */
export function Hero({ series }: { series: Series }) {
  const store = useStore();
  const episode = store.episodeOf(series);
  return (
    <View style={{ marginHorizontal: -20, height: 320, justifyContent: 'flex-end' }}>
      <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}>
        <Poster series={series} style={{ aspectRatio: undefined, height: '100%', borderRadius: 0 }} />
        <Shade color={INK} stops={[[0, 0.15], [0.35, 0], [0.72, 0.8], [1, 1]]} />
      </View>
      <View style={{ paddingHorizontal: 20, gap: 8 }}>
        <Txt kind="bold">Премьера</Txt>
        <Txt kind="title" style={{ fontSize: 30, lineHeight: 36 }}>{series.name}</Txt>
        <Txt>{`${series.genre}, ${series.age}. Первые ${series.free} серии бесплатно`}</Txt>
        <Button
          label={episode > 1 ? `Продолжить серию ${episode}` : 'Смотреть сейчас'}
          icon="play"
          onPress={() => {
            store.setTarget(series.id);
            router.navigate('/feed');
          }}
        />
      </View>
    </View>
  );
}
