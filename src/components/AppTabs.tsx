import { Tabs } from 'expo-router/js-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DARK, FONT } from '../theme';
import { Icon, type IconName } from './Icon';

export type Tab = { name: string; title: string; icon: IconName };

export function AppTabs({ tabs, theme }: { tabs: Tab[]; theme: typeof DARK }) {
  const { bottom } = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.active,
        tabBarInactiveTintColor: theme.muted,
        tabBarStyle: { backgroundColor: theme.bar, borderTopWidth: 0, elevation: 0, height: 64 + bottom, paddingTop: 6, paddingBottom: bottom + 6 },
        tabBarLabelStyle: { fontFamily: FONT.bold, fontSize: 12 },
        tabBarLabelPosition: 'below-icon',
      }}>
      {tabs.map((t) => (
        <Tabs.Screen key={t.name} name={t.name} options={{ title: t.title, tabBarIcon: ({ color }) => <Icon name={t.icon} color={String(color)} /> }} />
      ))}
    </Tabs>
  );
}
