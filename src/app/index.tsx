import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SvgXml } from 'react-native-svg';

import { Button, Txt } from '../components/ui';
import { ART } from '../data/art';
import { FONT, LIGHT, ThemeContext } from '../theme';

export default function Welcome() {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1 }}>
      <View style={{ flex: 1.6, justifyContent: 'flex-end', padding: 22, overflow: 'hidden' }}>
        <View style={[StyleSheet.absoluteFill, { bottom: -60 }]}>
          <SvgXml xml={ART.steppe.poster} width="100%" height="100%" preserveAspectRatio="xMidYMax slice" />
        </View>
        <Text accessibilityRole="header" style={[styles.logo, { top: insets.top + 18 }]}>iCinema</Text>
        <Button label="Смотреть сериалы" icon="play" onPress={() => router.replace('/feed')} />
      </View>
      <ThemeContext.Provider value={LIGHT}>
        <View style={{ flex: 1, justifyContent: 'center', gap: 8, padding: 22, paddingBottom: insets.bottom + 22, backgroundColor: LIGHT.bg }}>
          <Txt kind="title" style={{ fontSize: 23 }}>Снимаете сериалы?</Txt>
          <Txt style={{ marginBottom: 8 }}>Загружайте сами и получайте 70% дохода на карту</Txt>
          <Button label="Я автор" dark onPress={() => router.push('/cabinet')} />
        </View>
      </ThemeContext.Provider>
    </View>
  );
}

const styles = StyleSheet.create({ logo: { position: 'absolute', left: 22, fontFamily: FONT.display, fontSize: 28, color: '#fff' } });
