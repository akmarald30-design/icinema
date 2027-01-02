import { useVideoPlayer, VideoView } from 'expo-video';
import { router } from 'expo-router';
import { View } from 'react-native';

import { Icon } from '../components/Icon';
import { Button, LinkButton, Screen, Txt } from '../components/ui';
import { KEYS, keysFound, secretOpen } from '../data/keys';
import { PRIZES, prizeOf } from '../data/prizes';
import { TEST_MODE } from '../logic';
import { useStore } from '../store';
import { HOT, INK } from '../theme';

/** Приз за все ключи. Что внутри, видно только после открытия. */
export default function PrizePage() {
  const store = useStore();
  const prize = PRIZES.find((p) => p.id === store.prize);

  if (!secretOpen(store.keys)) {
    return (
      <Screen mode="viewer" modal>
        <Txt kind="title">Приз ещё закрыт</Txt>
        <Txt>{`Найдите все красные ключи. Сейчас у вас ${keysFound(store.keys)} из ${KEYS.length}.`}</Txt>
        <Button label="Мои ключи" icon="key" onPress={() => router.replace('/keys')} />
      </Screen>
    );
  }
  if (!prize) {
    return (
      <Screen mode="viewer" modal>
        <View style={{ alignItems: 'center', gap: 18, paddingVertical: 50 }}>
          <View style={{ width: 150, height: 150, borderRadius: 75, alignItems: 'center', justifyContent: 'center', backgroundColor: HOT }}>
            <Icon name="key" size={80} color={INK} />
          </View>
          <Txt kind="title" style={{ textAlign: 'center' }}>Все ключи у вас</Txt>
          <Txt style={{ textAlign: 'center' }}>Каждый месяц приз новый. Откройте и узнайте, что внутри.</Txt>
        </View>
        <Button label="Открыть приз" icon="key" onPress={() => store.openPrize(prizeOf(new Date()))} />
      </Screen>
    );
  }

  const used = !!prize.coupon && !store.coupon;
  return (
    <Screen mode="viewer" modal>
      <Txt kind="bold">Ваш приз</Txt>
      <Txt kind="title" style={{ fontSize: 32, lineHeight: 39 }}>{prize.title}</Txt>
      {prize.film ? <Film /> : null}
      <Txt>{used ? 'Вы уже использовали этот приз.' : prize.text}</Txt>
      {prize.code ? (
        <View style={{ padding: 24, borderRadius: 20, alignItems: 'center', backgroundColor: HOT }}>
          <Txt kind="title" style={{ color: INK, textAlign: 'center' }}>{prize.code}</Txt>
        </View>
      ) : null}
      {prize.coupon && !used ? <Button label="Выбрать сериал" icon="play" onPress={() => router.dismissTo('/catalog')} /> : null}
      {prize.film ? <Txt kind="small" muted>Для теста здесь отрывок мультфильма «Big Buck Bunny» © Blender Foundation, лицензия CC BY 3.0.</Txt> : null}
      {TEST_MODE ? <LinkButton label="Показать другой приз (тест)" onPress={() => store.openPrize(PRIZES[(PRIZES.indexOf(prize) + 1) % PRIZES.length])} /> : null}
    </Screen>
  );
}

function Film() {
  const player = useVideoPlayer(require('../../assets/demo/secret.mp4'), (p) => p.play());
  return <VideoView player={player} style={{ width: '100%', aspectRatio: 16 / 9, borderRadius: 18, overflow: 'hidden' }} contentFit="contain" nativeControls />;
}
