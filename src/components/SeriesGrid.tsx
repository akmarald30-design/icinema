import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

import type { Series } from '../data/series';
import { Poster } from './Poster';
import { Txt } from './ui';

export function SeriesGrid({ items }: { items: Series[] }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 16 }}>
      {items.map((s) => (
        <Pressable key={s.id} accessibilityRole="button" onPress={() => router.push({ pathname: '/series/[id]', params: { id: s.id } })} style={{ width: '48%' }}>
          <Poster series={s} />
          <Txt kind="bold" style={{ marginTop: 8 }}>{s.name}</Txt>
          <Txt kind="small" muted>{`${s.genre}, ${s.age}`}</Txt>
        </Pressable>
      ))}
    </View>
  );
}
