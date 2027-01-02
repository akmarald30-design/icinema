import { router, useLocalSearchParams } from 'expo-router';

import { close } from '../../close';
import { Button, LinkButton, Screen, Txt } from '../../components/ui';
import { useStore } from '../../store';

// Черновики. Перед запуском их заменит текст от юриста и настоящий адрес поддержки.
const PAGES: Record<string, { title: string; text: string[] }> = {
  support: { title: 'Поддержка', text: ['Напишите нам: help@icinema.example', 'Это пример адреса. Перед запуском здесь будет настоящий.'] },
  terms: { title: 'Условия', text: ['Подписка продлевается автоматически, пока вы её не отмените. Отменить можно в настройках Apple ID или Google Play.', 'Приз за красные ключи и серия за друга даются один раз, на деньги не обмениваются. Чтобы собрать ключи, покупать ничего не нужно. Apple и Google в акциях не участвуют.', 'Это черновик для теста.'] },
  privacy: { title: 'Мои данные', text: ['В тестовой версии покупки, сохранённые сериалы и история просмотра хранятся только на этом телефоне.', 'Номера карт приложение не запрашивает и не хранит.', 'Это черновик для теста.'] },
  delete: { title: 'Удалить аккаунт?', text: ['Пропадут покупки, сохранённые сериалы и кабинет автора. Вернуть их не получится.'] },
};

export default function Info() {
  const { page } = useLocalSearchParams<{ page: string }>();
  const store = useStore();
  const content = PAGES[page] ?? PAGES.support;

  return (
    <Screen mode="author" modal>
      <Txt kind="title">{content.title}</Txt>
      {content.text.map((t) => (
        <Txt key={t}>{t}</Txt>
      ))}
      {page === 'delete' ? (
        <>
          <Button
            dark
            label="Удалить навсегда"
            onPress={() => {
              store.reset();
              store.toast('Аккаунт удалён');
              router.dismissTo('/');
            }}
          />
          <LinkButton label="Оставить" onPress={close} />
        </>
      ) : (
        <Button dark label="Понятно" onPress={close} />
      )}
    </Screen>
  );
}
