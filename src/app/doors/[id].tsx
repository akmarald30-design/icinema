import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, View } from 'react-native';

import { openPlayer } from '../../close';
import { KeysBanner } from '../../components/KeysBanner';
import { NotFound } from '../../components/NotFound';
import { Poster } from '../../components/Poster';
import { LinkButton, Screen, Txt } from '../../components/ui';
import { doorsFrom } from '../../data/keys';
import { shareSeries } from '../../share';
import { useStore } from '../../store';
import { DEEP, HOT } from '../../theme';

/** После финала: три двери в другие истории. Что за дверью, видно только наполовину. */
export default function Doors() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const store = useStore();
  const series = store.find(id);
  if (!series) return <NotFound />;
  const enter = (to: string) => {
    store.setTarget(to);
    openPlayer();
  };

  return (
    <Screen mode="viewer" modal>
      <Txt kind="title">История закончилась. Куда дальше?</Txt>
      <Txt muted>За каждой дверью сразу начнётся другая история.</Txt>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {doorsFrom(series.id, store.catalog, store.keys).map(({ series: s, label }) => (
          <Pressable key={s.id} accessibilityRole="button" accessibilityLabel={`Дверь: ${label}`} onPress={() => enter(s.id)} style={({ pressed }) => ({ flex: 1, gap: 10, alignItems: 'center', opacity: pressed ? 0.75 : 1 })}>
            <View style={{ width: '100%', height: 230, borderTopLeftRadius: 60, borderTopRightRadius: 60, borderBottomLeftRadius: 8, borderBottomRightRadius: 8, overflow: 'hidden', borderWidth: 4, borderColor: HOT }}>
              <Poster series={s} style={{ aspectRatio: undefined, height: '100%', borderRadius: 0 }} />
              {/* Приоткрытая створка закрывает большую часть кадра. */}
              <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: '62%', backgroundColor: DEEP }} />
              <View style={{ position: 'absolute', left: '48%', top: '52%', width: 9, height: 9, borderRadius: 5, backgroundColor: HOT }} />
            </View>
            <Txt kind="bold" style={{ textAlign: 'center' }}>{label}</Txt>
          </Pressable>
        ))}
      </View>
      <KeysBanner />
      {series.status ? null : <LinkButton label={`Посоветовать «${series.name}» другу`} onPress={() => shareSeries(series.id, store.toast)} />}
      <LinkButton label="В каталог" onPress={() => router.dismissTo('/catalog')} />
    </Screen>
  );
}
