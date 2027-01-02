import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { close, openPlayer } from '../../close';
import { NotFound } from '../../components/NotFound';
import { Button, LinkButton, Screen, Txt } from '../../components/ui';
import { episodeCount, plansFor, TEST_MODE, type Plan } from '../../logic';
import { pay, PAY_ERROR, PAY_WITH } from '../../pay';
import { useStore } from '../../store';
import { SOFT } from '../../theme';

export default function Paywall() {
  const params = useLocalSearchParams<{ id: string; plan?: Plan['id']; episode?: string }>();
  const store = useStore();
  const [picked, setPicked] = useState<Plan['id']>(params.plan ?? 'one');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const series = store.find(params.id);
  if (!series) return <NotFound />;
  // Открываем ту серию, которую человек выбрал, или первую платную.
  const episode = Math.min(Number(params.episode) || series.free + 1, episodeCount(series));
  const plans = plansFor(series, store.coupon);
  const plan = plans.find((p) => p.id === picked) ?? plans[0];
  const info = (page: string) => router.push({ pathname: '/info/[page]', params: { page } });

  const buy = async () => {
    setBusy(true);
    setError('');
    const result = plan.id === 'one' && store.coupon === 100 ? 'ok' : await pay(plan.id);
    setBusy(false);
    if (result === 'cancelled') return;
    if (result !== 'ok') return setError(PAY_ERROR[result]);
    store.buy(series, plan.id, episode);
    store.setTarget(series.id);
    store.toast(plan.id === 'one' ? 'Сериал открыт. Приятного просмотра!' : 'Все сериалы открыты!');
    openPlayer();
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
      {error ? <Txt kind="bold" style={{ color: '#b3202f' }}>{error}</Txt> : null}
      {store.gifts && !store.can(series, episode) ? (
        <Button
          dark
          icon="gift"
          label={`Открыть серию ${episode} в подарок`}
          onPress={() => {
            store.openGift(series.id, episode);
            store.setTarget(series.id);
            openPlayer();
          }}
        />
      ) : null}
      <Button label={busy ? 'Открываем…' : plan.button} disabled={busy} onPress={buy} />
      <Txt kind="small" muted style={{ textAlign: 'center' }}>{plan.id === 'one' && store.coupon === 100 ? plan.terms : `${PAY_WITH}. ${plan.terms}`}</Txt>
      {TEST_MODE ? <Txt kind="bold" style={{ textAlign: 'center' }}>Это тест: деньги не списываются.</Txt> : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 20 }}>
        <LinkButton label="Восстановить покупки" onPress={() => store.toast(store.owned.length || store.sub ? 'Покупки восстановлены' : 'Покупок пока нет')} />
        <LinkButton label="Условия" onPress={() => info('terms')} />
        <LinkButton label="Мои данные" onPress={() => info('privacy')} />
      </View>
      {store.gifts ? null : <LinkButton label="Серия бесплатно за друга" onPress={() => router.push('/invite')} />}
      <LinkButton label="Не сейчас" onPress={close} />
    </Screen>
  );
}
