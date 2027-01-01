import { router } from 'expo-router';
import { Platform } from 'react-native';

/** Закрывает окно. Если его открыли по ссылке из Instagram, возвращаться некуда, поэтому ведём в каталог. */
export const close = () => (router.canGoBack() ? router.back() : router.replace('/catalog'));

const TABS = ['/catalog', '/feed', '/mine'] as const;
let lastTab: (typeof TABS)[number] | undefined;
/** Запоминает, на какой вкладке зритель был последней. */
export const rememberTab = (path: string) => {
  lastTab = TABS.find((t) => t === path) ?? lastTab;
};

/** Открывает плеер. В браузере сначала закрываем окна, потом меняем вкладку: иначе «Назад» телефона пропустит каталог. */
export const openPlayer = () => {
  if (Platform.OS !== 'web' || !lastTab || lastTab === '/feed') return router.dismissTo('/feed');
  router.dismissTo(lastTab);
  setTimeout(() => router.navigate('/feed'), 50);
};
