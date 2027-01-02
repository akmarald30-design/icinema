import Svg, { Path } from 'react-native-svg';

const PATHS = {
  play: 'M7 4l13 8-13 8z',
  film: 'M3 7h12v10H3zM15 11l6-3v8l-6-3',
  share: 'M12 15V3M8 7l4-4 4 4M6 11v9h12v-9',
  heart: 'M12 20S4 15 4 9a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 6-8 11-8 11z',
  save: 'M6 4h12v16l-6-4-6 4z',
  list: 'M4 6h16M4 12h16M4 18h10',
  flag: 'M5 21V4h13l-3 4 3 4H5',
  lock: 'M6 11h12v9H6zM9 11V8a3 3 0 0 1 6 0v3',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l5 5',
  person: 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4 21c0-5 4-6 8-6s8 1 8 6',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  chart: 'M4 20V10M10 20V4M16 20v-7M21 20H3',
  card: 'M3 6h18v13H3zM3 10h18',
  doc: 'M6 3h9l4 4v14H6zM9 12h7M9 16h7',
  sound: 'M4 9v6h4l5 4V5L8 9zM17 9a4 4 0 0 1 0 6',
  mute: 'M4 9v6h4l5 4V5L8 9zM17 9l4 6M21 9l-4 6',
  up: 'M12 19V5M6 11l6-6 6 6',
  down: 'M12 5v14M6 13l6 6 6-6',
  close: 'M6 6l12 12M18 6L6 18',
  prev: 'M15 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7',
  file: 'M12 16V4M7 9l5-5 5 5M4 20h16',
  pause: 'M8 5v14M16 5v14',
  back10: 'M11 5L7 9l4 4M7 9h7a5 5 0 0 1 0 10H8',
  fwd10: 'M13 5l4 4-4 4M17 9h-7a5 5 0 0 0 0 10h6',
  shrink: 'M4 5h16v14H4zM12 12h8v7h-8z',
  check: 'M5 12l5 5 9-10',
  gift: 'M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7C7 7 7 3 9 3s3 4 3 4 1-4 3-4 2 4-3 4',
  key: 'M8 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 12h9M17 12v4M21 12v3',
};

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 24, color, filled }: { name: IconName; size?: number; color: string; filled?: boolean }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d={PATHS[name]} stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill={filled ? color : 'none'} />
    </Svg>
  );
}
