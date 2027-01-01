import { router } from 'expo-router';
import { View } from 'react-native';

import { Button, Card, LinkButton, Screen, Txt } from '../../components/ui';
import { DEMO_SALES } from '../../demo';
import { money, split } from '../../logic';
import { useStore } from '../../store';
import { HOT, INK } from '../../theme';

export default function Payouts() {
  const store = useStore();
  const light = { color: '#ffeeec' };

  return (
    <Screen mode="author" onBack={() => router.navigate('/cabinet')}>
      <Txt kind="title">Выплаты</Txt>
      <View style={{ aspectRatio: 1.7, borderRadius: 22, padding: 20, justifyContent: 'space-between', overflow: 'hidden', backgroundColor: INK }}>
        <View style={{ position: 'absolute', right: -60, top: -70, width: 220, height: 220, borderRadius: 110, backgroundColor: HOT }} />
        <Txt kind="bold" style={light}>{store.card ? 'Ваша карта' : 'Карта не привязана'}</Txt>
        <View>
          <Txt kind="heading" style={[light, { fontSize: 21, letterSpacing: 1 }]}>{`•••• •••• •••• ${store.card ? '4242' : '••••'}`}</Txt>
          <Txt kind="small" style={light}>{store.card ? 'Тестовая карта' : 'Сюда будут приходить деньги'}</Txt>
        </View>
      </View>
      {store.card ? (
        <LinkButton label="Отвязать карту" onPress={() => store.setCard(false)} />
      ) : (
        <>
          <Button
            dark
            icon="card"
            label="Привязать тестовую карту"
            onPress={() => {
              store.setCard(true);
              store.toast('Карта привязана');
            }}
          />
          <Txt kind="small" muted>В готовом приложении здесь откроется защищённая форма платёжного сервиса. Сейчас настоящую карту вводить не нужно.</Txt>
        </>
      )}
      <Card>
        <Txt muted>К выплате, пример</Txt>
        <Txt kind="title">{money(split(DEMO_SALES + store.sold).author)}</Txt>
        <Txt>{store.card ? 'Придёт на карту автоматически.' : 'Деньги накапливаются. Привяжите карту, чтобы их получить.'}</Txt>
      </Card>
      <Card>
        <Txt kind="heading">Когда придут деньги</Txt>
        <Txt>Магазин приложений перечисляет площадке деньги с задержкой: Apple примерно до 45 дней после конца месяца. Потом мы отправляем вашу долю на карту.</Txt>
      </Card>
    </Screen>
  );
}
