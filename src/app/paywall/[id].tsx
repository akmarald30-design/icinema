import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { close } from '../../close';
import { NotFound } from '../../components/NotFound';
import { Button, LinkButton, Screen, Txt } from '../../components/ui';
import { episodeCount, plansFor, TEST_MODE, type Plan } from '../../logic';
import { useStore } from '../../store';
import { SOFT } from '../../theme';

export default function Paywall() {
  const params = useLocalSearchParams<{ id: string; plan?: Plan['id']; episode?: string }>();
  const store = useStore();
  const [picked, setPicked] = useState<Plan['id']>(params.plan ?? 'one');
  const series = store.find(params.id);
  if (!series) return <NotFound />;
  // Открываем ту серию, которую человек выбрал, или первую платную.
  const episode = Math.min(Number(params.episode) || series.free + 1, episodeCount(series));
  const plans = plansFor(series);
  const plan = plans.find((p) => p.id === picked) ?? plans[0];
  const info = (page: string) => router.push({ pathname: '/info/[page]', params: { page } });

  const buy = () => {
    store.buy(series, plan.id, episode);
    store.setTarget(series.id);
    store.toast(plan.id === 'one' ? 'Сериал открыт. Приятного просмотра!' : 'Все сериалы открыты!');
    router.dismissTo('/feed');
  };

  return (
    <Screen mode="author" modal>
      <View style={{ gap: 6 }}>
        <Txt kind="title">{series.hook}</Txt>
        <Txt muted>{`Продолжение в серии ${episode}. Выберите, как смотреть:`}</Txt>
      </View>
      <View style={{ gap: 10 }}>
        {plans.map((p) => (
          <Pressable
            key={p.id}
            accessibilityRole="radio"
            accessibilityState={{ checked: p.id === plan.id }}
            aria-checked={p.id === plan.id}
            onPress={() => setPicked(p.id)}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 78, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 16, borderWidth: 3, borderColor: p.id === plan.id ? '#d9322f' : SOFT, backgroundColor: '#fff' }}>
            <View style={{ flex: 1 }}>
              <Txt kind="bold">{p.name}</Txt>
              <Txt kind="small" muted>{p.note}</Txt>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Txt kind="heading" style={{ fontSize: 20 }}>{p.price}</Txt>
              <Txt kind="small" muted>{p.period}</Txt>
            </View>
          </Pressable>
        ))}
      </View>
      <Button label={plan.button} onPress={buy} />
      <Txt kind="small" muted style={{ textAlign: 'center' }}>{plan.terms}</Txt>
      {TEST_MODE ? <Txt kind="bold" style={{ textAlign: 'center' }}>Это тест: деньги не списываются.</Txt> : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 20 }}>
        <LinkButton label="Восстановить покупки" onPress={() => store.toast(store.owned.length || store.sub ? 'Покупки восстановлены' : 'Покупок пока нет')} />
        <LinkButton label="Условия" onPress={() => info('terms')} />
        <LinkButton label="Мои данные" onPress={() => info('privacy')} />
      </View>
      <LinkButton label="Не сейчас" onPress={close} />
    </Screen>
  );
}
