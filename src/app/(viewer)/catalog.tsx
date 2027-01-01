import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { SeriesGrid } from '../../components/SeriesGrid';
import { Chip, Field, Item, Screen, Txt } from '../../components/ui';
import { GENRES } from '../../data/series';
import { episodeCount } from '../../logic';
import { useStore } from '../../store';

export default function Catalog() {
  const store = useStore();
  const [query, setQuery] = useState('');
  const [genre, setGenre] = useState('Все');
  const found = store.catalog.filter((s) => (genre === 'Все' || s.genre === genre) && s.name.toLowerCase().includes(query.trim().toLowerCase()));
  const started = store.catalog.filter((s) => (store.position[s.id] ?? 1) > 1);

  return (
    <Screen mode="viewer" backLabel="На главную" onBack={() => router.dismissTo('/')}>
      <Txt kind="title">Что посмотреть</Txt>
      <Field label="Поиск" value={query} onChangeText={setQuery} returnKeyType="search" autoCorrect={false} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20, flexGrow: 0 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 20 }}>
        {['Все', ...GENRES].map((g) => (
          <Chip key={g} label={g} selected={g === genre} onPress={() => setGenre(g)} />
        ))}
      </ScrollView>
      {started.length && !query && genre === 'Все' ? (
        <View style={{ gap: 8 }}>
          <Txt kind="heading">Продолжить</Txt>
          {started.map((s) => (
            <Item
              key={s.id}
              label={s.name}
              note={`Серия ${store.episodeOf(s)} из ${episodeCount(s)}`}
              icon="play"
              onPress={() => {
                store.setTarget(s.id);
                router.navigate('/feed');
              }}
            />
          ))}
        </View>
      ) : null}
      {found.length ? <SeriesGrid items={found} /> : <Txt muted>Ничего не нашлось</Txt>}
    </Screen>
  );
}
