import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Button, Card, Chip, LinkButton, Screen, Txt } from '../components/ui';
import { authorIncome, money, STORE_FEE, TEST_MODE, WEB_FEE } from '../logic';
import { HOT } from '../theme';

const PRICE = 500;
const STEPS = [
  ['Загрузите сериал', 'Вертикальное видео, серии по 1–3 минуты. Ничего переснимать не нужно.'],
  ['Покажите 2 серии в Instagram', 'Под ними ваша ссылка. Она сразу открывает ваш сериал.'],
  ['Зритель покупает продолжение', '70% дохода после комиссий, налогов и возвратов ваши. Права остаются у вас.'],
];

/** Страница-приглашение. Её отправляют авторам, студиям и школам ссылкой /authors/ */
export default function Authors() {
  const [buyers, setBuyers] = useState(100);
  return (
    <Screen mode="author" onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))} backLabel={router.canGoBack() ? 'Назад' : 'На главную'}>
      <Txt kind="title" style={{ fontSize: 32, lineHeight: 39 }}>Твой сериал. 70% твои</Txt>
      <Txt>Две серии показываешь в Instagram, продолжение зрители покупают в iCinema.</Txt>
      <View style={{ gap: 14, padding: 18, borderRadius: 24, backgroundColor: HOT }}>
        <Txt kind="bold">Сколько человек купят сериал</Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {[50, 100, 500, 1000].map((n) => (
            <Chip key={n} label={String(n)} selected={n === buyers} onPress={() => setBuyers(n)} />
          ))}
        </View>
        <View>
          <Txt kind="bold">Вам до налогов</Txt>
          <Txt kind="title" style={{ fontSize: 34, lineHeight: 42 }}>{money(authorIncome(PRICE, buyers, WEB_FEE))}</Txt>
          <Txt kind="small">{`Если купили на сайте. В App Store и Google Play: ${money(authorIncome(PRICE, buyers, STORE_FEE))}.`}</Txt>
        </View>
        <Txt kind="small">{`Пример при цене ${money(PRICE)}, а не обещание дохода.`}</Txt>
      </View>
      {STEPS.map(([title, text], i) => (
        <Card key={title}>
          <Txt kind="heading">{`${i + 1}. ${title}`}</Txt>
          <Txt>{text}</Txt>
        </Card>
      ))}
      <Card>
        <Txt kind="heading">Первым 50 авторам</Txt>
        <Txt>Значок «Основатель» и место на главной в первый месяц.</Txt>
      </Card>
      <Button dark label="Стать автором" icon="film" onPress={() => router.push('/cabinet')} />
      {TEST_MODE ? <Txt kind="small" muted>Сейчас идёт тест: кабинет можно попробовать, но загруженный сериал пока виден только вам.</Txt> : null}
      <LinkButton label="Посмотреть, как это видит зритель" onPress={() => router.push('/catalog')} />
    </Screen>
  );
}
