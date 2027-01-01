import { router } from 'expo-router';

import { Rules } from '../../components/Rules';
import { LinkButton, Screen, Txt } from '../../components/ui';

export default function RulesPage() {
  return (
    <Screen mode="author">
      <Txt kind="title">Правила для авторов</Txt>
      <Rules />
      <LinkButton label="Перейти к просмотру" onPress={() => router.replace('/feed')} />
    </Screen>
  );
}
