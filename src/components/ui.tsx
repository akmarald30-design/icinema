import type { ReactNode } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type StyleProp, type TextInputProps, type TextStyle, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { close } from '../close';
import { useStore } from '../store';
import { DARK, FONT, HOT, INK, LIGHT, ThemeContext, useTheme } from '../theme';
import { Icon, type IconName } from './Icon';

type TxtProps = { children: ReactNode; kind?: keyof typeof text; muted?: boolean; style?: StyleProp<TextStyle>; lines?: number };

export function Txt({ children, kind = 'body', muted, style, lines }: TxtProps) {
  const t = useTheme();
  return (
    <Text accessibilityRole={kind === 'title' || kind === 'heading' ? 'header' : undefined} numberOfLines={lines} style={[text[kind], { color: muted ? t.muted : t.text }, style]}>
      {children}
    </Text>
  );
}

const text = StyleSheet.create({
  title: { fontFamily: FONT.display, fontSize: 26, lineHeight: 32 },
  heading: { fontFamily: FONT.heavy, fontSize: 18, lineHeight: 24 },
  bold: { fontFamily: FONT.bold, fontSize: 16, lineHeight: 22 },
  body: { fontFamily: FONT.regular, fontSize: 16, lineHeight: 23 },
  small: { fontFamily: FONT.regular, fontSize: 14, lineHeight: 20 },
});

/** «Назад» всегда на виду: стоит над прокруткой. */
function Back({ label, onPress }: { label: string; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.back, { opacity: pressed ? 0.7 : 1 }]}>
      <Icon name="prev" size={22} color={t.text} />
      <Txt kind="bold">{label}</Txt>
    </Pressable>
  );
}

type ScreenProps = { mode: 'viewer' | 'author'; modal?: boolean; onBack?: () => void; backLabel?: string; children: ReactNode };

/** Прокручиваемый экран. mode задаёт цвета зрителя или автора. У окон (modal) кнопка «Назад» есть всегда. */
export function Screen({ mode, modal, onBack = modal ? close : undefined, backLabel = 'Назад', children }: ScreenProps) {
  const t = mode === 'author' ? LIGHT : DARK;
  const insets = useSafeAreaInsets();
  // На iPhone окно не доходит до верха экрана, поэтому отступ под часы ему не нужен.
  const top = modal && Platform.OS === 'ios' ? 0 : insets.top;
  return (
    <ThemeContext.Provider value={t}>
      {onBack ? (
        <View style={{ paddingTop: top + 8, paddingHorizontal: 10, alignItems: 'flex-start', backgroundColor: t.bg }}>
          <Back label={backLabel} onPress={onBack} />
        </View>
      ) : null}
      <ScrollView
        style={{ flex: 1, backgroundColor: t.bg }}
        contentContainerStyle={{ padding: 20, paddingTop: onBack ? 8 : top + 20, paddingBottom: (modal ? insets.bottom : 0) + 28, gap: 18 }}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets>
        {children}
      </ScrollView>
    </ThemeContext.Provider>
  );
}

type ButtonProps = { label: string; onPress: () => void; icon?: IconName; dark?: boolean; disabled?: boolean };

export function Button({ label, onPress, icon, dark, disabled }: ButtonProps) {
  const color = dark ? '#ffffff' : INK;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.button, { backgroundColor: dark ? INK : HOT, opacity: disabled ? 0.45 : pressed ? 0.85 : 1 }]}>
      {icon ? <Icon name={icon} size={20} color={color} filled={icon === 'play'} /> : null}
      <Text style={[styles.buttonText, { color }]}>{label}</Text>
    </Pressable>
  );
}

export function LinkButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.link}>
      <Txt kind="bold" style={{ textDecorationLine: 'underline' }}>{label}</Txt>
    </Pressable>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  return <View style={[styles.card, { backgroundColor: t.card }, style]}>{children}</View>;
}

export function Item({ label, note, icon = 'next', onPress }: { label: string; note?: string; icon?: IconName; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.item, { backgroundColor: t.card, opacity: pressed ? 0.8 : 1 }]}>
      <View style={{ flex: 1 }}>
        <Txt kind="bold">{label}</Txt>
        {note ? <Txt kind="small" muted>{note}</Txt> : null}
      </View>
      <Icon name={icon} size={20} color={t.text} filled={icon === 'play'} />
    </Pressable>
  );
}

export function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected }} onPress={onPress} style={[styles.chip, { backgroundColor: selected ? t.text : t.card }]}>
      <Txt kind="bold" style={{ color: selected ? t.bg : t.text }}>{label}</Txt>
    </Pressable>
  );
}

export function Check({ label, checked, onPress }: { label: string; checked: boolean; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked }} aria-checked={checked} onPress={onPress} style={[styles.item, { backgroundColor: t.card }]}>
      <View style={[styles.box, { borderColor: t.text, backgroundColor: checked ? t.text : 'transparent' }]}>
        {checked ? <Icon name="check" size={18} color={t.card} /> : null}
      </View>
      <Txt kind="bold" style={{ flex: 1 }}>{label}</Txt>
    </Pressable>
  );
}

export function Field({ label, ...input }: { label: string } & TextInputProps) {
  const t = useTheme();
  return (
    <View style={{ gap: 6 }}>
      <Txt kind="small" style={{ fontFamily: FONT.bold }}>{label}</Txt>
      <TextInput accessibilityLabel={label} {...input} style={[styles.input, { backgroundColor: t.card, color: t.text }, input.multiline && { minHeight: 96, textAlignVertical: 'top' }]} />
    </View>
  );
}

export function Toast() {
  const { message } = useStore();
  const insets = useSafeAreaInsets();
  if (!message) return null;
  return (
    <View accessibilityLiveRegion="polite" style={[styles.toast, { top: insets.top + 8 }]}>
      <Text style={styles.toastText}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  button: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, minHeight: 54, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 16 },
  buttonText: { fontFamily: FONT.heavy, fontSize: 17, textAlign: 'center', flexShrink: 1 },
  back: { minHeight: 48, paddingHorizontal: 8, flexDirection: 'row', alignItems: 'center', gap: 6 },
  link: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  card: { padding: 16, borderRadius: 20, gap: 6 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 16 },
  chip: { height: 44, paddingHorizontal: 16, borderRadius: 22, justifyContent: 'center' },
  box: { width: 26, height: 26, borderRadius: 8, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  input: { minHeight: 50, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 14, borderWidth: 2, borderColor: '#b98088', fontFamily: FONT.bold, fontSize: 16 },
  toast: { position: 'absolute', left: 20, right: 20, padding: 14, borderRadius: 16, backgroundColor: '#8fd0e8', pointerEvents: 'none' },
  toastText: { fontFamily: FONT.bold, fontSize: 16, color: '#10232c', textAlign: 'center' },
});
