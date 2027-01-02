import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { Icon } from '../../components/Icon';
import { Button, Screen, Txt } from '../../components/ui';
import { useStore } from '../../store';
import { HOT, INK } from '../../theme';

/** Сюда друг приходит по ссылке-приглашению. Подарок даётся один раз. */
export default function Invited() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const store = useStore();
  const mine = code === store.code;
  const used = !mine && !!store.invitedBy;
  return (
    <Screen mode="viewer">
      <Txt kind="title" style={{ fontSize: 20 }}>iCinema</Txt>
      <View style={{ alignItems: 'center', gap: 20, paddingVertical: 50 }}>
        <View style={{ width: 150, height: 150, borderRadius: 75, alignItems: 'center', justifyContent: 'center', backgroundColor: HOT }}>
          <Icon name="gift" size={76} color={INK} />
        </View>
        <Txt kind="title" style={{ textAlign: 'center' }}>{mine ? 'Это ваша ссылка' : used ? 'Подарок уже у вас' : 'Друг дарит вам серию'}</Txt>
        <Txt style={{ textAlign: 'center' }}>{mine ? 'Отправьте её другу, и серию получите вы оба.' : used ? 'Подарок по приглашению даётся один раз.' : 'Первые серии всех сериалов и так бесплатны. Подарок откроет ещё одну платную.'}</Txt>
      </View>
      <Button
        label={mine || used ? 'Смотреть сериалы' : 'Забрать подарок'}
        icon="play"
        onPress={() => {
          if (!mine && !used) store.acceptInvite(code);
          router.replace('/catalog');
        }}
      />
    </Screen>
  );
}
