import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

import type { Series } from '../data/series';
import { episodeCount, episodesText } from '../logic';
import { Poster } from './Poster';
import { Txt } from './ui';
import { FONT } from '../theme';

export function SeriesGrid({ items }: { items: Series[] }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 16 }}>
      {items.map((s) => (
        <Pressable key={s.id} accessibilityRole="button" onPress={() => router.push({ pathname: '/series/[id]', params: { id: s.id } })} style={{ width: '48%' }}>
          <View>
            <Poster series={s} />
            <View style={{ position: 'absolute', left: 8, bottom: 8, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, backgroundColor: 'rgba(29,6,13,0.82)' }}>
              <Txt kind="small" style={{ fontFamily: FONT.bold }}>{episodesText(episodeCount(s))}</Txt>
            </View>
          </View>
          <Txt kind="bold" style={{ marginTop: 8 }}>{s.name}</Txt>
          <Txt kind="small" muted>{`${s.genre}, ${s.age}`}</Txt>
        </Pressable>
      ))}
    </View>
  );
}
