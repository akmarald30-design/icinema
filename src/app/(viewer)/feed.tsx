import { router, useIsFocused } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, FlatList, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';

import { Slide } from '../../components/Slide';
import { Screen, Txt } from '../../components/ui';
import type { Series } from '../../data/series';
import { useStore } from '../../store';
import { DEEP } from '../../theme';

export default function Feed() {
  const { catalog, target, setTarget } = useStore();
  const focused = useIsFocused();
  const list = useRef<FlatList<Series>>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [index, setIndex] = useState(0);
  const [awake, setAwake] = useState(true);
  const current = Math.min(index, Math.max(0, catalog.length - 1));

  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => setAwake(s === 'active'));
    return () => sub.remove();
  }, []);

  const go = useCallback((i: number, animated: boolean) => {
    setIndex(i);
    list.current?.scrollToOffset({ offset: i * size.height, animated });
  }, [size.height]);

  // Сериал выбрали в каталоге: показываем его.
  useEffect(() => {
    if (!target || !size.height || !focused) return;
    const i = catalog.findIndex((s) => s.id === target);
    const id = setTimeout(() => {
      if (i >= 0) go(i, false);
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
        <FlatList
          ref={list}
          data={catalog}
          keyExtractor={(s) => s.id}
          pagingEnabled
          showsVerticalScrollIndicator={false}
          onScroll={onScroll}
          scrollEventThrottle={16}
          initialNumToRender={1}
          maxToRenderPerBatch={1}
          windowSize={3}
          getItemLayout={(_, i) => ({ length: size.height, offset: size.height * i, index: i })}
          renderItem={({ item, index: i }) => (
            <Slide series={item} active={i === current && focused} awake={awake} width={size.width} height={size.height} onSeriesEnd={() => go((i + 1) % catalog.length, i + 1 < catalog.length)} />
          )}
        />
      ) : null}
    </View>
  );
}
