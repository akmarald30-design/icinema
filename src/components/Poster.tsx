import { useVideoPlayer, VideoView } from 'expo-video';
import { Image, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { ART } from '../data/art';
import type { Series, VideoFile } from '../data/series';

/** Первый кадр видео вместо постера. */
export function VideoThumb({ uri }: { uri: VideoFile }) {
  const player = useVideoPlayer(uri, (p) => {
    p.muted = true;
  });
  return <VideoView player={player} style={[StyleSheet.absoluteFill, { width: '100%', height: '100%' }]} contentFit="cover" nativeControls={false} />;
}

export function Poster({ series, style }: { series: Series; style?: StyleProp<ViewStyle> }) {
  const art = ART[series.id];
  return (
    <View style={[{ width: '100%', aspectRatio: 3 / 4, borderRadius: 18, overflow: 'hidden', backgroundColor: '#4a1825' }, style]}>
      {series.cover ? <Image source={series.cover} style={{ width: '100%', height: '100%' }} resizeMode="cover" /> : series.videos ? <VideoThumb uri={series.videos[0]} /> : art ? <SvgXml xml={art.poster} width="100%" height="100%" preserveAspectRatio="xMidYMid slice" /> : null}
    </View>
  );
}
