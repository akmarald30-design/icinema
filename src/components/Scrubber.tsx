import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { PanResponder, StyleSheet, Text, View } from 'react-native';

import { clock } from '../logic';
import { FONT, HOT } from '../theme';

type Props = { time: number; duration: number; expanded: boolean; onSeek: (seconds: number) => void; onScrub: (active: boolean) => void };

/** Полоса просмотра: нажмите или потяните, чтобы перемотать. */
export function Scrubber({ time, duration, expanded, onSeek, onScrub }: Props) {
  const [drag, setDrag] = useState<number | null>(null);
  const bar = useRef<ComponentRef<typeof View>>(null);
  const box = useRef({ x: 0, width: 1 });
  const latest = useRef({ duration, onSeek, onScrub });
  useEffect(() => {
    latest.current = { duration, onSeek, onScrub };
  });

  const pan = useMemo(() => {
    const at = (pageX: number) => Math.min(1, Math.max(0, (pageX - box.current.x) / box.current.width));
    let part = 0;
    const end = (seek: boolean) => {
      if (seek) latest.current.onSeek(part * latest.current.duration);
      setDrag(null);
      latest.current.onScrub(false);
    };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => {
        part = at(e.nativeEvent.pageX);
        setDrag(part);
        latest.current.onScrub(true);
      },
      onPanResponderMove: (e) => {
        part = at(e.nativeEvent.pageX);
        setDrag(part);
      },
      onPanResponderRelease: () => end(true),
      onPanResponderTerminate: () => end(false),
    });
  }, []);

  const part = drag ?? (duration > 0 ? Math.min(1, time / duration) : 0);
  const big = expanded || drag !== null;
  const shown = drag === null ? time : drag * duration;

  return (
    <View style={styles.row}>
      {big ? <Text style={styles.time}>{clock(shown)}</Text> : null}
      <View
        ref={bar}
        {...pan.panHandlers}
        onLayout={() => bar.current?.measureInWindow((x, _y, width) => width > 0 && (box.current = { x, width }))}
        accessibilityRole="adjustable"
        accessibilityLabel="Перемотка"
        accessibilityValue={{ min: 0, max: Math.round(duration), now: Math.round(shown), text: `${clock(shown)} из ${clock(duration)}` }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => onSeek(Math.min(duration, Math.max(0, time + (e.nativeEvent.actionName === 'increment' ? 10 : -10))))}
        style={styles.touch}>
        <View style={[styles.track, { height: drag !== null ? 8 : big ? 5 : 3 }]}>
          <View style={[styles.fill, { width: `${part * 100}%` }]} />
        </View>
        {big ? <View style={[styles.knob, { left: `${part * 100}%` }, drag !== null && { transform: [{ scale: 1.4 }] }]} /> : null}
      </View>
      {big ? <Text style={[styles.time, { textAlign: 'right' }]}>{clock(duration)}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 40 },
  time: { width: 38, fontFamily: FONT.bold, fontSize: 13, color: '#fff', fontVariant: ['tabular-nums'] },
  touch: { flex: 1, height: 40, justifyContent: 'center' },
  track: { borderRadius: 4, overflow: 'hidden', backgroundColor: 'rgba(255,238,236,0.35)', pointerEvents: 'none' },
  fill: { height: '100%', backgroundColor: HOT },
  knob: { position: 'absolute', width: 14, height: 14, marginLeft: -7, borderRadius: 7, backgroundColor: '#fff', pointerEvents: 'none' },
});
