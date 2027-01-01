import { router } from 'expo-router';

/** Закрывает окно. Если его открыли по ссылке из Instagram, возвращаться некуда, поэтому ведём в ленту. */
export const close = () => (router.canGoBack() ? router.back() : router.replace('/feed'));
