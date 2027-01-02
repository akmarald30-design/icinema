import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { Hero } from '../../components/Hero';
import { KeysBanner } from '../../components/KeysBanner';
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

  const browsing = !query && genre === 'Все';

  return (
    <Screen mode="viewer" backLabel="На главную" onBack={() => router.dismissTo('/')}>
      <Txt kind="title">Что посмотреть</Txt>
      <Field label="Поиск" value={query} onChangeText={setQuery} returnKeyType="search" autoCorrect={false} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20, flexGrow: 0 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 20 }}>
        {['Все', ...GENRES].map((g) => (
          <Chip key={g} label={g} selected={g === genre} onPress={() => setGenre(g)} />
        ))}
      </ScrollView>
      {browsing && store.catalog[0] ? <Hero series={store.catalog[0]} /> : null}
      {browsing ? <KeysBanner /> : null}
      {started.length && browsing ? (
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
      {browsing ? <Txt kind="heading">Все сериалы</Txt> : null}
      {found.length ? <SeriesGrid items={found} /> : <Txt muted>Ничего не нашлось</Txt>}
    </Screen>
  );
}
