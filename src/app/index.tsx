import { router } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, type IconName } from '../components/Icon';
import { Shade } from '../components/Shade';
import { DEEP, FONT, HOT, INK } from '../theme';

/** Наклон линии между половинами, в градусах. */
const TILT = 7.5;

export default function Welcome() {
  const insets = useSafeAreaInsets();
  // На компьютере приложение уже окна браузера, поэтому берём настоящий размер экрана приложения.
  const screen = useWindowDimensions();
  const [size, setSize] = useState<{ width: number; height: number }>();
  const { width, height } = size ?? screen;
  const middle = Math.round(height * 0.53);
  const rise = Math.round((width / 2) * Math.tan((TILT * Math.PI) / 180));
  const side = Math.round(width * 0.3);

  return (
    <View style={{ flex: 1, overflow: 'hidden', backgroundColor: DEEP }} onLayout={(e) => setSize(e.nativeEvent.layout)}>
      <View style={[styles.layer, { top: 0, left: 0, right: 0, height: middle + rise }]}>
        <Image source={require('../../assets/cover/viewer.jpg')} style={styles.image} resizeMode="cover" />
        <Shade color={DEEP} stops={[[0, 0.55], [0.3, 0], [0.5, 0.05], [0.88, 0.88], [1, 0.92]]} />
      </View>
      {/* Рамка повёрнута, а картинка в ней повёрнута обратно: получается ровное фото с косым краем. */}
      <View style={[styles.layer, { top: middle, left: -side, right: -side, bottom: -side, borderTopWidth: 5, borderColor: DEEP, backgroundColor: HOT, transform: [{ rotate: `${-TILT}deg` }] }]}>
        <View style={[StyleSheet.absoluteFill, { transform: [{ rotate: `${TILT}deg` }] }]}>
          <View style={{ position: 'absolute', left: side, width, top: -rise - 12, height: height - middle + rise + 24, overflow: 'hidden' }}>
            <View style={{ position: 'absolute', right: -width * 0.2, top: -width * 0.25, width: width * 0.78, height: width * 0.78, borderRadius: width * 0.39, backgroundColor: '#ff7a6e' }} />
            <Text style={[styles.share, { top: rise + Math.max(18, (height - middle) * 0.1), fontSize: Math.min(width * 0.31, (height - middle) * 0.36), lineHeight: Math.min(width * 0.36, (height - middle) * 0.42) }]}>70%</Text>
          </View>
        </View>
      </View>

      <Half label="Смотреть сериалы" note="Первые серии бесплатно" icon="play" color={HOT} style={{ top: 0, height: middle, paddingBottom: rise + 14 }} onPress={() => router.push('/catalog')} />
      <Half dark label="Стань автором" note="Зарабатывай до 70%" icon="film" color={INK} style={{ top: middle, bottom: 0, paddingBottom: insets.bottom + 34 }} onPress={() => router.push('/authors')} />
      <Text accessibilityRole="header" style={[styles.logo, { top: insets.top + 18 }]}>iCinema</Text>
    </View>
  );
}

type HalfProps = { label: string; note: string; icon: IconName; color: string; dark?: boolean; style: object; onPress: () => void };

/** Нажимается вся половина экрана, а не только кружок. */
function Half({ label, note, icon, color, dark, style, onPress }: HalfProps) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityHint={note} onPress={onPress} style={({ pressed }) => [styles.half, style, { opacity: pressed ? 0.75 : 1 }]}>
      <View style={{ flex: 1, gap: 6 }}>
        <Text style={[styles.title, dark && { color: INK }]}>{label}</Text>
        <Text style={[styles.note, dark && { color: INK, fontFamily: FONT.bold }]}>{note}</Text>
      </View>
      <View style={[styles.round, { backgroundColor: color }]}>
        <Icon name={icon} size={28} color={dark ? '#ffeeec' : INK} filled={icon === 'play'} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  layer: { position: 'absolute', overflow: 'hidden' },
  image: { width: '100%', height: '100%' },
  logo: { position: 'absolute', left: 22, fontFamily: FONT.display, fontSize: 26, color: '#fff', pointerEvents: 'none' },
  share: { position: 'absolute', left: 16, fontFamily: FONT.display, letterSpacing: -4, color: INK },
  half: { position: 'absolute', left: 0, right: 0, paddingHorizontal: 22, flexDirection: 'row', alignItems: 'flex-end', gap: 14 },
  title: { fontFamily: FONT.display, fontSize: 28, lineHeight: 34, color: '#fff' },
  note: { fontFamily: FONT.regular, fontSize: 16, lineHeight: 22, color: '#fff' },
  round: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center' },
});
