import { useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

/** Затемнение поверх картинки, чтобы текст читался. stops: место от 0 до 1 и плотность. */
export function Shade({ color, stops }: { color: string; stops: [number, number][] }) {
  const id = `shade${useId().replace(/\W/g, '')}`;
  return (
    <View style={[StyleSheet.absoluteFill, { pointerEvents: 'none' }]}>
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            {stops.map(([at, opacity]) => (
              <Stop key={at} offset={at} stopColor={color} stopOpacity={opacity} />
            ))}
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}
