import { router } from 'expo-router';
import { View } from 'react-native';

import { openPlayer } from '../close';
import { Icon } from '../components/Icon';
import { Button, Item, Screen, Txt } from '../components/ui';
import { KEYS, keysFound, secretOpen } from '../data/keys';
import { useStore } from '../store';
import { HOT, INK } from '../theme';

/** Охота за красными ключами: сколько найдено и где искать остальные. */
export default function Keys() {
  const store = useStore();
  const count = keysFound(store.keys);
  const open = secretOpen(store.keys);

  return (
    <Screen mode="viewer" modal>
      <Txt kind="title">{open ? 'Все ключи у вас' : 'Одна тайна на все сериалы'}</Txt>
      <Txt>{open ? 'Осталось открыть приз.' : 'Во время серий на пару секунд появляется красный ключ. Успейте нажать. Семь ключей открывают приз. Каждый месяц он новый: тайный фильм, скидка, сериал в подарок или сюрприз от партнёра.'}</Txt>
      <View accessible accessibilityLabel={`Найдено ключей: ${count} из ${KEYS.length}`} style={{ flexDirection: 'row', gap: 6 }}>
        {KEYS.map((k, i) => (
          <View key={k.id} style={{ flex: 1, height: 58, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: i < count ? HOT : '#4a1825' }}>
            <Icon name="key" size={24} color={i < count ? INK : '#a56672'} />
          </View>
        ))}
      </View>
      {open ? <Button label={store.prize ? 'Посмотреть приз' : 'Открыть приз'} icon="key" onPress={() => router.push('/prize')} /> : null}
      <Txt kind="heading">{open ? 'Где они были' : `Найдено ${count} из ${KEYS.length}. Подсказки:`}</Txt>
      <View style={{ gap: 8 }}>
        {KEYS.map((k) => {
          const found = store.keys.includes(k.id);
          return (
            <Item
              key={k.id}
              label={k.hint}
              note={found ? `Найден: ${store.find(k.series)?.name}, серия ${k.episode}` : 'Ещё не найден'}
              icon={found ? 'check' : 'search'}
              onPress={() => {
                if (!found) return router.dismissTo('/catalog');
                store.setEpisode(k.series, k.episode);
                store.setTarget(k.series);
                openPlayer();
              }}
            />
          );
        })}
      </View>
      <Txt kind="small" muted>Все ключи спрятаны в бесплатных сериях.</Txt>
    </Screen>
  );
}
