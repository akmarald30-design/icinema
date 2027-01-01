import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Rules } from '../components/Rules';
import { Button, Check, LinkButton, Screen, Txt } from '../components/ui';
import { useStore } from '../store';

const TERMS = [
  'Сериал мой или у меня есть разрешение на показ',
  'Музыку и шрифты можно использовать',
  'Люди в кадре согласны. Если им нет 18, согласны родители',
  'Принимаю договор: 70% мне, 30% площадке',
];

export default function Join() {
  const store = useStore();
  const [checked, setChecked] = useState<number[]>([]);

  return (
    <Screen mode="author" onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))}>
      <Txt kind="title">Ваш сериал. 70% дохода вам</Txt>
      <Txt>Прочитайте правила и отметьте все пункты.</Txt>
      <Rules />
      <View style={{ gap: 8 }}>
        {TERMS.map((t, i) => (
          <Check key={t} label={t} checked={checked.includes(i)} onPress={() => setChecked((c) => (c.includes(i) ? c.filter((x) => x !== i) : [...c, i]))} />
        ))}
      </View>
      <Button
        dark
        label="Открыть кабинет"
        disabled={checked.length < TERMS.length}
        onPress={() => {
          store.agree();
          store.toast('Кабинет открыт. Осталось привязать карту');
          router.replace('/payouts');
        }}
      />
      <LinkButton label="Перейти к просмотру" onPress={() => router.dismissTo('/catalog')} />
    </Screen>
  );
}
