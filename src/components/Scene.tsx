import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { ART, type Layer, type Motion } from '../data/art';

const native = Platform.OS !== 'web';
const TIME: Record<Motion, number> = { wave: 1800, sway: 3800, bob: 1100, shake: 450, snow: 6000 };
const TINT = ['transparent', 'rgba(60,10,70,0.22)', 'rgba(5,25,70,0.38)', 'rgba(90,20,0,0.28)', 'rgba(255,200,120,0.16)'];
const ZOOM = [1.02, 1.22, 1.5];

export function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduced).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => sub.remove();
  }, []);
  return reduced;
}

type Size = { width: number; height: number };

function MovingLayer({ layer, running, width, height }: { layer: Layer; running: boolean } & Size) {
  const [value] = useState(() => new Animated.Value(0.5));
  const { motion } = layer;

  useEffect(() => {
    if (!motion || !running) return;
    const step = (toValue: number) =>
      Animated.timing(value, { toValue, duration: TIME[motion], easing: motion === 'snow' ? Easing.linear : Easing.inOut(Easing.sin), useNativeDriver: native });
    if (motion === 'snow') value.setValue(0);
    const loop = Animated.loop(motion === 'snow' ? step(1) : Animated.sequence([step(1), step(0)]));
    loop.start();
    return () => loop.stop();
  }, [motion, running, value]);

  const range = (from: number, to: number) => value.interpolate({ inputRange: [0, 1], outputRange: [from, to] });
  const svg = <SvgXml xml={layer.xml} width={width} height={height} preserveAspectRatio="xMidYMid slice" />;

  if (!motion) return <View style={StyleSheet.absoluteFill}>{svg}</View>;
  if (motion === 'snow') {
    return (
      <Animated.View style={{ position: 'absolute', left: 0, top: -height, transform: [{ translateY: range(0, height) }] }}>
        {svg}
        {svg}
      </Animated.View>
    );
  }
  // Рисунок 300×450 заполняет экран, лишнее обрезано. Шарф вращается вокруг плеча, точка (172, 290).
  const scale = Math.max(width / 300, height / 450);
  const moves = {
    wave: [{ rotate: value.interpolate({ inputRange: [0, 1], outputRange: ['-6deg', '6deg'] }) }],
    sway: [{ translateX: range(-9 * scale, 11 * scale) }],
    bob: [{ translateY: range(0, -7 * scale) }],
    shake: [{ translateY: range(0, 2 * scale) }],
  };
  const origin = [width / 2 + (172 - 150) * scale, height / 2 + (290 - 225) * scale, 0];
  return <Animated.View style={[StyleSheet.absoluteFill, { transformOrigin: origin, transform: moves[motion] }]}>{svg}</Animated.View>;
}

/** Рисованная сцена: слои движутся, камера плавно приближается на каждой реплике. */
export function Scene({ id, episode, line, focus, running, width, height }: { id: string; episode: number; line: number; focus: [number, number][]; running: boolean } & Size) {
  const reduced = useReducedMotion();
  const [x] = useState(() => new Animated.Value(0));
  const [y] = useState(() => new Animated.Value(0));
  const [zoom] = useState(() => new Animated.Value(1.02));

  useEffect(() => {
    if (reduced) return;
    const z = ZOOM[(line + (episode % 2 ? 0 : 1)) % ZOOM.length];
    const [fx, fy] = focus[(line + episode) % focus.length];
    const to = (value: Animated.Value, toValue: number) =>
      Animated.timing(value, { toValue, duration: 3600, easing: Easing.out(Easing.quad), useNativeDriver: native });
    const move = Animated.parallel([to(zoom, z), to(x, (0.5 - fx / 100) * width * (z - 1)), to(y, (0.5 - fy / 100) * height * (z - 1))]);
    move.start();
    return () => move.stop();
  }, [episode, line, focus, width, height, reduced, x, y, zoom]);

  return (
    <View style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ translateX: x }, { translateY: y }, { scale: zoom }] }]}>
        {ART[id].layers.map((layer, i) => (
          <MovingLayer key={i} layer={layer} running={running && !reduced} width={width} height={height} />
        ))}
      </Animated.View>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: TINT[(episode - 1) % TINT.length] }]} />
    </View>
  );
}
