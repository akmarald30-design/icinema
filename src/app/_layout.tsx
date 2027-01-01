import { Onest_400Regular } from '@expo-google-fonts/onest/400Regular';
import { Onest_600SemiBold } from '@expo-google-fonts/onest/600SemiBold';
import { Onest_700Bold } from '@expo-google-fonts/onest/700Bold';
import { Unbounded_700Bold } from '@expo-google-fonts/unbounded/700Bold';
import { useFonts } from 'expo-font';
import { Stack, usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { View } from 'react-native';

import { Toast } from '../components/ui';
import { StoreProvider, useStore } from '../store';
import { INK } from '../theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

// У автора светлый фон, поэтому часы и батарея вверху экрана тёмные.
const AUTHOR_PAGES = ['/join', '/cabinet', '/upload', '/payouts', '/rules'];

export default function RootLayout() {
  return (
    <StoreProvider>
      <App />
    </StoreProvider>
  );
}

function App() {
  const { ready } = useStore();
  const author = AUTHOR_PAGES.includes(usePathname());
  const [loaded, error] = useFonts({ Onest_400Regular, Onest_600SemiBold, Onest_700Bold, Unbounded_700Bold });
  const show = ready && (loaded || !!error);

  useEffect(() => {
    if (show) SplashScreen.hideAsync().catch(() => {});
  }, [show]);

  if (!show) return null;
  return (
    <View style={{ flex: 1, backgroundColor: INK }}>
      <StatusBar style={author ? 'dark' : 'light'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: INK } }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="(viewer)" options={{ animation: 'fade' }} />
        <Stack.Screen name="(author)" options={{ animation: 'fade' }} />
        <Stack.Screen name="join" />
        <Stack.Screen name="series/[id]" options={{ presentation: 'modal' }} />
        <Stack.Screen name="paywall/[id]" options={{ presentation: 'modal' }} />
        <Stack.Screen name="report/[id]" options={{ presentation: 'modal' }} />
        <Stack.Screen name="info/[page]" options={{ presentation: 'modal' }} />
      </Stack>
      <Toast />
    </View>
  );
}
