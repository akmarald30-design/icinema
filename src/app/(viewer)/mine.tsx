import { router } from 'expo-router';
import { View } from 'react-native';

import { KeysBanner } from '../../components/KeysBanner';
import { SeriesGrid } from '../../components/SeriesGrid';
import { Button, Card, Item, LinkButton, Screen, Txt } from '../../components/ui';
import { useStore } from '../../store';

export default function Mine() {
  const store = useStore();
  const saved = store.catalog.filter((s) => store.saved.includes(s.id));
  const owned = store.owned.flatMap((id) => store.find(id) ?? []);
  const info = (page: string) => router.push({ pathname: '/info/[page]', params: { page } });

  return (
    <Screen mode="viewer" onBack={() => router.navigate('/catalog')}>
      <Txt kind="title">Моё</Txt>
      <Card>
        <Txt kind="heading">{store.sub === 'month' ? 'Подписка на месяц' : store.sub === 'half' ? 'Подписка на полгода' : 'Подписки нет'}</Txt>
        <Txt muted style={{ marginBottom: 8 }}>{store.sub ? 'Открыты все сериалы' : 'Подписка открывает все сериалы сразу'}</Txt>
        {store.sub ? (
          <LinkButton
            label="Отменить подписку"
            onPress={() => {
              store.cancelSub();
              store.toast('Подписка отменена');
            }}
          />
        ) : store.catalog[0] ? (
          <Button label="Выбрать подписку" onPress={() => router.push({ pathname: '/paywall/[id]', params: { id: store.catalog[0].id, plan: 'month' } })} />
        ) : null}
      </Card>
      <View style={{ gap: 8 }}>
        <KeysBanner />
        <Item icon="gift" label="Пригласить друга" note={store.gifts ? `Серий в подарок: ${store.gifts}` : 'Серия в подарок вам обоим'} onPress={() => router.push('/invite')} />
      </View>
      {owned.length ? (
        <View style={{ gap: 8 }}>
          <Txt kind="heading">Куплено</Txt>
          {owned.map((s) => (
            <Item
              key={s.id}
              label={s.name}
              icon="play"
              onPress={() => {
                store.setTarget(s.id);
                router.navigate('/feed');
              }}
            />
          ))}
        </View>
      ) : null}
      <Txt kind="heading">Сохранённые</Txt>
      {saved.length ? <SeriesGrid items={saved} /> : <Txt muted>Нажмите на закладку во время просмотра, и сериал появится здесь.</Txt>}
      <Button label="Я автор, хочу загрузить сериал" icon="plus" onPress={() => router.push('/authors')} />
      <View style={{ gap: 8 }}>
        {store.hidden.map((a) => (
          <Item key={a} label={`Скрыт: ${a}`} note="Нажмите, чтобы вернуть" icon="plus" onPress={() => store.unhide(a)} />
        ))}
        <Item label="Восстановить покупки" onPress={() => store.toast(store.owned.length || store.sub ? 'Покупки восстановлены' : 'Покупок пока нет')} />
        <Item label="Поддержка" onPress={() => info('support')} />
        <Item label="Условия" onPress={() => info('terms')} />
        <Item label="Мои данные" onPress={() => info('privacy')} />
        <Item label="Удалить аккаунт" onPress={() => info('delete')} />
      </View>
    </Screen>
  );
}
