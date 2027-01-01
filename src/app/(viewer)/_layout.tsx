import { AppTabs } from '../../components/AppTabs';
import { DARK } from '../../theme';

export default function ViewerLayout() {
  return (
    <AppTabs
      theme={DARK}
      tabs={[
        { name: 'feed', title: 'Лента', icon: 'play' },
        { name: 'catalog', title: 'Каталог', icon: 'search' },
        { name: 'mine', title: 'Моё', icon: 'person' },
      ]}
    />
  );
}
