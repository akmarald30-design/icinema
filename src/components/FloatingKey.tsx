import { useEffect, useState } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet } from 'react-native';

import { Icon } from './Icon';

const NATIVE = Platform.OS !== 'web';

/** Красный ключ поверх видео. Не останавливает просмотр: не успел нажать, он исчез. */
export function FloatingKey({ x, y, onPress }: { x: number; y: number; onPress: () => void }) {
  const [pop] = useState(() => new Animated.Value(0));
  const [sway] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.spring(pop, { toValue: 1, friction: 5, useNativeDriver: NATIVE }).start();
    const loop = Animated.loop(
      Animated.sequence([1, -1, 0].map((toValue) => Animated.timing(sway, { toValue, duration: 320, easing: Easing.inOut(Easing.quad), useNativeDriver: NATIVE }))),
    );
    loop.start();
    return () => loop.stop();
  }, [pop, sway]);

  return (
    <Animated.View style={[styles.place, { left: `${x}%`, top: `${y}%`, transform: [{ scale: pop }, { rotate: sway.interpolate({ inputRange: [-1, 1], outputRange: ['-12deg', '12deg'] }) }] }]}>
      <Pressable accessibilityRole="button" accessibilityLabel="Взять красный ключ" hitSlop={14} onPress={onPress} style={styles.key}>
        <Icon name="key" size={34} color="#d9122f" />
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  place: { position: 'absolute' },
  key: { width: 62, height: 62, borderRadius: 31, alignItems: 'center', justifyContent: 'center', backgroundColor: '#ffeeec' },
});
