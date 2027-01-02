import { router } from 'expo-router';

import { KEYS, keysFound, secretOpen } from '../data/keys';
import { useStore } from '../store';
import { Item } from './ui';

/** Полоска с найденными ключами. Ведёт на экран охоты. */
export function KeysBanner() {
  const { keys } = useStore();
  const n = keysFound(keys);
  return (
    <Item
      icon="key"
      label={secretOpen(keys) ? 'Все ключи у вас' : `Красные ключи: ${n} из ${KEYS.length}`}
      note={secretOpen(keys) ? 'Ваш приз ждёт' : 'Найдите все и откройте тайный приз'}
      onPress={() => router.push(secretOpen(keys) ? '/prize' : '/keys')}
    />
  );
}
