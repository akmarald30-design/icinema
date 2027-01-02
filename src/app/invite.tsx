import { View } from 'react-native';

import { Icon } from '../components/Icon';
import { Button, Card, LinkButton, Screen, Txt } from '../components/ui';
import { inviteLink, TEST_MODE } from '../logic';
import { shareText } from '../share';
import { useStore } from '../store';
import { HOT, INK } from '../theme';

/** Пригласи друга: серия в подарок обоим. */
export default function Invite() {
  const store = useStore();
  return (
    <Screen mode="viewer" modal>
      <Txt kind="title">Подари другу серию и получи свою</Txt>
      <Txt>Друг открывает вашу ссылку и сразу получает одну платную серию. Вы тоже получите серию, когда он придёт.</Txt>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, padding: 20, borderRadius: 24, backgroundColor: HOT }}>
        <Icon name="gift" size={46} color={INK} />
        <View style={{ flex: 1 }}>
          <Txt kind="bold" style={{ color: INK }}>Серий в подарок у вас</Txt>
          <Txt kind="title" style={{ color: INK, fontSize: 34, lineHeight: 42 }}>{store.gifts}</Txt>
        </View>
      </View>
      <Button label="Отправить ссылку другу" icon="share" onPress={() => shareText(`Дарю тебе серию в iCinema: ${inviteLink(store.code)}`, store.toast)} />
      <Card>
        <Txt kind="heading">Как потратить</Txt>
        <Txt>Дойдите до платной серии. На экране покупки появится кнопка «Открыть серию в подарок».</Txt>
      </Card>
      {TEST_MODE ? <LinkButton label="Друг пришёл (тест)" onPress={store.friendCame} /> : null}
    </Screen>
  );
}
