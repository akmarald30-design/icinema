import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { Icon, type IconName } from '../../components/Icon';
import { VideoThumb } from '../../components/Poster';
import { Button, Card, Chip, Field, Screen, Txt } from '../../components/ui';
import { AGES, GENRES } from '../../data/series';
import { money, split } from '../../logic';
import { useStore } from '../../store';
import { HOT, INK, SOFT } from '../../theme';

type Clip = { key: string; uri: string; name: string };
const EMPTY = { name: '', about: '', genre: GENRES[0], age: '12+', free: 2, price: '500' };

export default function Upload() {
  const store = useStore();
  const [form, setForm] = useState(EMPTY);
  const [clips, setClips] = useState<Clip[]>([]);
  const set = (patch: Partial<typeof EMPTY>) => setForm((f) => ({ ...f, ...patch }));
  const price = Number(form.price) || 0;

  const pick = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['videos'], allowsMultipleSelection: true, orderedSelection: true });
      if (result.canceled) return;
      const added = result.assets.map((a, i) => ({ key: `${Date.now()}-${i}`, uri: a.uri, name: a.fileName ?? 'Видео' }));
      setClips((c) => [...c, ...added]);
    } catch {
      store.toast('Не получилось открыть галерею. Проверьте доступ к фото в настройках');
    }
  };

  const raise = (i: number) => setClips((c) => c.map((x, j) => (j === i - 1 ? c[i] : j === i ? c[i - 1] : x)));

  const send = () => {
    if (!clips.length) return store.toast('Сначала выберите видео');
    if (!form.name.trim()) return store.toast('Напишите название');
    if (price <= 0) return store.toast('Укажите цену');
    store.addSeries({
      id: `my-${Date.now()}`,
      name: form.name.trim(),
      genre: form.genre,
      author: 'Мой кабинет',
      age: form.age,
      hook: 'Что было дальше?',
      about: form.about.trim() || 'Новый сериал',
      free: form.free,
      price,
      videos: clips.map((c) => c.uri),
      status: 'review',
    });
    setForm(EMPTY);
    setClips([]);
    store.toast('Отправлено на проверку');
    router.navigate('/cabinet');
  };

  return (
    <Screen mode="author" onBack={() => router.navigate('/cabinet')}>
      <Txt kind="title">Новый сериал</Txt>
      <Pressable accessibilityRole="button" onPress={pick} style={{ minHeight: 120, borderWidth: 2, borderStyle: 'dashed', borderColor: INK, borderRadius: 20, alignItems: 'center', justifyContent: 'center', gap: 6 }}>
        <Icon name="file" size={30} color={INK} />
        <Txt kind="bold">Выбрать видео</Txt>
        <Txt kind="small" muted>Можно сразу несколько серий</Txt>
      </Pressable>
      {clips.map((c, i) => (
        <Card key={c.key} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10 }}>
          <View style={{ width: 46, height: 62, borderRadius: 10, overflow: 'hidden', backgroundColor: INK }}>
            <VideoThumb uri={c.uri} />
          </View>
          <View style={{ flex: 1 }}>
            <Txt kind="bold">{`Серия ${i + 1}`}</Txt>
            <Txt kind="small" muted lines={1}>{c.name}</Txt>
          </View>
          <Square icon="up" label={`Поднять серию ${i + 1}`} disabled={!i} onPress={() => raise(i)} />
          <Square icon="close" label={`Убрать серию ${i + 1}`} onPress={() => setClips((all) => all.filter((x) => x.key !== c.key))} />
        </Card>
      ))}
      <Field label="Название" value={form.name} maxLength={40} onChangeText={(name) => set({ name })} />
      <Field label="О чём сериал" value={form.about} maxLength={160} multiline onChangeText={(about) => set({ about })} />
      <Choice label="Жанр" options={GENRES} value={form.genre} onChange={(genre) => set({ genre })} />
      <Choice label="Возраст" options={AGES} value={form.age} onChange={(age) => set({ age })} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Txt kind="bold" style={{ flex: 1 }}>Бесплатных серий</Txt>
        <Square icon="minus" label="Меньше бесплатных серий" disabled={form.free <= 1} onPress={() => set({ free: form.free - 1 })} />
        <Txt kind="heading">{form.free}</Txt>
        <Square icon="plus" label="Больше бесплатных серий" disabled={form.free >= 5} onPress={() => set({ free: form.free + 1 })} />
      </View>
      <Field label="Цена всего сериала, ₸" value={form.price} keyboardType="number-pad" maxLength={6} onChangeText={(v) => set({ price: v.replace(/\D/g, '') })} />
      <Card style={{ backgroundColor: HOT }}>
        <Txt kind="bold">{`С каждой покупки вам около ${money(split(price).author)}`}</Txt>
      </Card>
      <Button dark label="Отправить на проверку" onPress={send} />
      <Txt kind="small" muted>В тесте видео остаются на вашем телефоне, а сериал пропадёт после закрытия приложения.</Txt>
    </Screen>
  );
}

function Choice({ label, options, value, onChange }: { label: string; options: string[]; value: string; onChange: (v: string) => void }) {
  return (
    <View style={{ gap: 8 }}>
      <Txt kind="bold">{label}</Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {options.map((o) => (
          <Chip key={o} label={o} selected={o === value} onPress={() => onChange(o)} />
        ))}
      </View>
    </View>
  );
}

function Square({ icon, label, disabled, onPress }: { icon: IconName; label: string; disabled?: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress} style={{ width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: SOFT, opacity: disabled ? 0.4 : 1 }}>
      <Icon name={icon} size={20} color={INK} />
    </Pressable>
  );
}
