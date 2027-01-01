import { Platform, Share } from 'react-native';

import { seriesLink } from './logic';

/** Отправляет ссылку на сериал. В браузере без меню «Поделиться» копирует её. */
export async function shareSeries(id: string, toast: (text: string) => void) {
  const url = seriesLink(id);
  try {
    if (Platform.OS !== 'web') await Share.share({ message: url });
    else if (navigator.share) await navigator.share({ url });
    else {
      await navigator.clipboard.writeText(url);
      toast('Ссылка скопирована');
    }
  } catch (e) {
    // Человек сам закрыл меню: это не ошибка.
    if ((e as Error)?.name !== 'AbortError') toast(url);
  }
}
