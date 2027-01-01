import { router } from 'expo-router';

import { close } from '../close';
import { Button, Screen, Txt } from './ui';

export function NotFound() {
  return (
    <Screen mode="viewer" onBack={close}>
      <Txt kind="title">Сериал не найден</Txt>
      <Txt muted>Возможно, автор его убрал.</Txt>
      <Button label="Открыть каталог" onPress={() => router.dismissTo('/catalog')} />
    </Screen>
  );
}
