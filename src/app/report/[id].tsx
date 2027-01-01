import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { close } from '../../close';
import { NotFound } from '../../components/NotFound';
import { Item, LinkButton, Screen, Txt } from '../../components/ui';
import { useStore } from '../../store';

const REASONS = ['Украденный сериал', 'Насилие или жестокость', 'Сексуальный контент', 'Оскорбления или травля'];

export default function Report() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const store = useStore();
  const series = store.find(id);
  if (!series) return <NotFound />;

  return (
    <Screen mode="viewer" modal>
      <Txt kind="title">Что не так?</Txt>
      <View style={{ gap: 8 }}>
        {REASONS.map((r) => (
          <Item
            key={r}
            label={r}
            onPress={() => {
              // TODO: отправлять жалобу на сервер, когда он появится.
              store.toast('Спасибо. В тесте жалоба никуда не отправляется');
              close();
            }}
          />
        ))}
      </View>
      <Item
        label={`Скрыть автора: ${series.author}`}
        icon="close"
        onPress={() => {
          store.hide(series.author);
          store.toast('Автор скрыт. Вернуть можно в «Моё»');
          router.dismissTo('/feed');
        }}
      />
      <LinkButton label="Отмена" onPress={close} />
    </Screen>
  );
}
