import { Platform, Share } from 'react-native';

import { seriesLink } from './logic';

export const shareSeries = (id: string, toast: (text: string) => void) => shareText(seriesLink(id), toast);

/** Отправляет ссылку. В браузере без меню «Поделиться» копирует её. */
export async function shareText(text: string, toast: (text: string) => void) {
  try {
    if (Platform.OS !== 'web') await Share.share({ message: text });
    else if (navigator.share) await navigator.share({ text });
    else {
      await navigator.clipboard.writeText(text);
      toast('Ссылка скопирована');
    }
  } catch (e) {
    // Человек сам закрыл меню: это не ошибка.
    if ((e as Error)?.name !== 'AbortError') toast(text);
  }
}
