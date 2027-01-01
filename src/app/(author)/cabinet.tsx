import { router } from 'expo-router';
import { View } from 'react-native';

import { Poster } from '../../components/Poster';
import { Card, Item, LinkButton, Screen, Txt } from '../../components/ui';
import { MY_DEMO } from '../../data/series';
import { DEMO_FUNNEL, DEMO_SALES } from '../../demo';
import { episodeCount, money, split, TEST_MODE } from '../../logic';
import { shareSeries } from '../../share';
import { useStore } from '../../store';
import { HOT, INK, SOFT } from '../../theme';

export default function Cabinet() {
  const store = useStore();
  const income = split(DEMO_SALES + store.sold);
  const parts: [string, string, number][] = [
    [HOT, 'Вам, 70%', income.author],
    [INK, 'Площадке, 30%', income.platform],
    ['#b98088', 'Комиссия магазина, 15%', income.fee],
  ];

  return (
    <Screen mode="author" backLabel="На главную" onBack={() => router.dismissTo('/')}>
      <View>
        <Txt kind="bold">{MY_DEMO.author}</Txt>
        <Txt kind="small" muted>Кабинет автора</Txt>
      </View>
      <View>
        <Txt>Ваш доход за месяц</Txt>
        <Txt kind="title" style={{ fontSize: 34, lineHeight: 42 }}>{money(income.author)}</Txt>
      </View>
      <View style={{ flexDirection: 'row', gap: 3, height: 28, borderRadius: 10, overflow: 'hidden' }}>
        {parts.map(([color, label, sum]) => (
          <View key={label} style={{ flex: sum, backgroundColor: color }} />
        ))}
      </View>
      <View style={{ gap: 6 }}>
        {parts.map(([color, label, sum]) => (
          <View key={label} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View style={{ width: 12, height: 12, borderRadius: 4, backgroundColor: color }} />
            <Txt style={{ flex: 1 }}>{label}</Txt>
            <Txt kind="bold">{money(sum)}</Txt>
          </View>
        ))}
      </View>
      <Txt kind="small" muted>{`Пример до налогов. Купите «${MY_DEMO.name}» как зритель, и доход вырастет.`}</Txt>
      {store.card ? null : <Item label="Привяжите карту, чтобы получать деньги" onPress={() => router.navigate('/payouts')} />}
      <Txt kind="heading">Мои сериалы</Txt>
      {[...store.mine, MY_DEMO].map((s) => (
        <Card key={s.id} style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
          <Poster series={s} style={{ width: 66, borderRadius: 12 }} />
          <View style={{ flex: 1, alignItems: 'flex-start' }}>
            <Txt kind="bold">{s.name}</Txt>
            <Txt kind="small" muted>{`${s.status === 'review' ? 'На проверке' : 'В каталоге'}, серий: ${episodeCount(s)}`}</Txt>
            {s.status === 'review' ? (
              TEST_MODE ? (
                <LinkButton
                  label="Одобрить (тест)"
                  onPress={() => {
                    store.approve(s.id);
                    store.toast('Сериал появился в ленте зрителей');
                  }}
                />
              ) : null
            ) : (
              <>
                <LinkButton
                  label="Посмотреть как зритель"
                  onPress={() => {
                    store.setTarget(s.id);
                    router.dismissTo('/feed');
                  }}
                />
                {/* Загруженные сериалы пока только на этом телефоне, по ссылке их никто не увидит. */}
                {s.status ? null : <LinkButton label="Ссылка для Instagram" onPress={() => shareSeries(s.id, store.toast)} />}
              </>
            )}
          </View>
        </Card>
      ))}
      <Card>
        <Txt kind="heading">Путь зрителя</Txt>
        <Txt kind="small" muted>{`Пример для «${MY_DEMO.name}»`}</Txt>
        {DEMO_FUNNEL.map(([label, n]) => (
          <View key={label} style={{ marginTop: 8, gap: 5 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Txt>{label}</Txt>
              <Txt kind="bold">{money(n).slice(0, -2)}</Txt>
            </View>
            <View style={{ height: 12, borderRadius: 6, backgroundColor: SOFT }}>
              <View style={{ height: 12, borderRadius: 6, backgroundColor: INK, width: `${(n / DEMO_FUNNEL[0][1]) * 100}%` }} />
            </View>
          </View>
        ))}
      </Card>
      <LinkButton label="Перейти к просмотру" onPress={() => router.dismissTo('/catalog')} />
    </Screen>
  );
}
