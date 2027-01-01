import { router } from 'expo-router';

import { Button, Screen, Txt } from './ui';

export function NotFound() {
  return (
    <Screen mode="viewer">
      <Txt kind="title">Сериал не найден</Txt>
      <Txt muted>Возможно, автор его убрал.</Txt>
      <Button label="Открыть ленту" onPress={() => router.dismissTo('/feed')} />
    </Screen>
  );
}
