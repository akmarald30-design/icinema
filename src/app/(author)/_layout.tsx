import { Redirect } from 'expo-router';

import { AppTabs } from '../../components/AppTabs';
import { useStore } from '../../store';
import { LIGHT } from '../../theme';

export default function AuthorLayout() {
  const { agreed } = useStore();
  if (!agreed) return <Redirect href="/join" />;
  return (
    <AppTabs
      theme={LIGHT}
      tabs={[
        { name: 'cabinet', title: 'Кабинет', icon: 'chart' },
        { name: 'upload', title: 'Загрузить', icon: 'plus' },
        { name: 'payouts', title: 'Выплаты', icon: 'card' },
        { name: 'rules', title: 'Правила', icon: 'doc' },
      ]}
    />
  );
}
