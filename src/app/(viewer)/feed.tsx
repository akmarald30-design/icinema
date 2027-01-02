import { router, useIsFocused } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, ScrollView, View, type ScrollViewInstance, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';

import { Slide } from '../../components/Slide';
import { Screen, Txt } from '../../components/ui';
import { useStore } from '../../store';
import { DEEP } from '../../theme';

export default function Feed() {
  const { catalog, target, setTarget } = useStore();
  const focused = useIsFocused();
  const list = useRef<ScrollViewInstance>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [index, setIndex] = useState(0);
  const [awake, setAwake] = useState(true);
  const current = Math.min(index, Math.max(0, catalog.length - 1));

  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => setAwake(s === 'active'));
    return () => sub.remove();
  }, []);

  const go = useCallback((i: number) => {
    setIndex(i);
    list.current?.scrollTo({ y: i * size.height, animated: false });
  }, [size.height]);

  // Сериал выбрали в каталоге: показываем его.
  useEffect(() => {
    if (!target || !size.height || !focused) return;
    const i = catalog.findIndex((s) => s.id === target);
    const id = setTimeout(() => {
      if (i >= 0) go(i);
      setTarget(null);
    }, 0);
    return () => clearTimeout(id);
  }, [target, size.height, focused, catalog, go, setTarget]);

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const i = Math.round(e.nativeEvent.contentOffset.y / size.height);
    if (i !== index && i >= 0 && i < catalog.length) setIndex(i);
  };

  if (!catalog.length) {
    return (
      <Screen mode="viewer" onBack={() => router.navigate('/catalog')}>
        <Txt kind="title">Лента пуста</Txt>
        <Txt muted>Вы скрыли всех авторов. Вернуть их можно в разделе «Моё».</Txt>
      </Screen>
    );
  }

  return (
    <View
      style={{ flex: 1, backgroundColor: DEEP }}
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        if (width && height) setSize({ width, height });
      }}>
      {size.height ? (
        <ScrollView ref={list} pagingEnabled showsVerticalScrollIndicator={false} onScroll={onScroll} scrollEventThrottle={16}>
          {/* Место есть под каждый сериал, поэтому прокрутка к любому точная. Рисуем только текущий и соседние. */}
          {catalog.map((item, i) => (
            <View key={item.id} style={size}>
              {Math.abs(i - current) <= 1 ? <Slide series={item} active={i === current && focused} awake={awake} width={size.width} height={size.height} /> : null}
            </View>
          ))}
        </ScrollView>
      ) : null}
    </View>
  );
}
