import React, { useRef, useState, useCallback } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  ViewStyle,
  StyleProp,
  Platform,
} from 'react-native';
import { Spacing } from '@/constants/theme';

type Props = {
  uri: string;
  style?: StyleProp<ViewStyle>;
};

function formatTime(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

// expo-av requires a development build (native module ExponentAV).
// We guard the import so screens that import VideoPlayer don't crash in Expo Go.
let Video: any = null;
let ResizeMode: any = { CONTAIN: 'contain' };
try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const av = require('expo-av');
  Video = av.Video;
  ResizeMode = av.ResizeMode;
} catch {
  // Running in Expo Go — native module unavailable
}

export function VideoPlayer({ uri, style }: Props) {
  const videoRef = useRef<any>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [positionMs, setPositionMs] = useState(0);
  const [durationMs, setDurationMs] = useState(0);

  const onPlaybackStatusUpdate = useCallback((status: any) => {
    if (!status.isLoaded) return;
    setIsPlaying(status.isPlaying);
    setPositionMs(status.positionMillis ?? 0);
    if (status.durationMillis) setDurationMs(status.durationMillis);
  }, []);

  const togglePlay = async () => {
    if (!videoRef.current) return;
    if (isPlaying) {
      await videoRef.current.pauseAsync();
    } else {
      await videoRef.current.playAsync();
    }
  };

  const progress = durationMs > 0 ? positionMs / durationMs : 0;

  // Fallback UI when expo-av native module is unavailable (Expo Go)
  if (!Video) {
    return (
      <View style={[styles.container, style, styles.unavailable]}>
        <Text style={styles.unavailableText}>
          Video playback requires a development build.{'\n'}
          Run: npx expo run:android / npx expo run:ios
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, style]}>
      <Video
        ref={videoRef}
        source={{ uri }}
        style={styles.video}
        resizeMode={ResizeMode.CONTAIN}
        onPlaybackStatusUpdate={onPlaybackStatusUpdate}
        useNativeControls={false}
      />
      <View style={styles.controls}>
        <Pressable onPress={togglePlay} style={styles.playButton} accessibilityLabel={isPlaying ? 'Pause' : 'Play'}>
          <Text style={styles.playIcon}>{isPlaying ? '⏸' : '▶️'}</Text>
        </Pressable>
        <View style={styles.progressWrapper}>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { flex: progress }]} />
            <View style={{ flex: 1 - progress }} />
          </View>
          <Text style={styles.time}>
            {formatTime(positionMs)} / {formatTime(durationMs)}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { backgroundColor: '#000', borderRadius: 8, overflow: 'hidden' },
  video: { width: '100%', aspectRatio: 16 / 9 },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.7)',
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.one,
  },
  playButton: { marginRight: Spacing.two },
  playIcon: { fontSize: 20 },
  progressWrapper: { flex: 1 },
  progressBar: {
    flexDirection: 'row',
    height: 4,
    borderRadius: 2,
    backgroundColor: '#444',
    overflow: 'hidden',
    marginBottom: 2,
  },
  progressFill: { backgroundColor: '#4F46E5' },
  time: { color: '#fff', fontSize: 11 },
  unavailable: {
    backgroundColor: '#1a1a2e',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 180,
  },
  unavailableText: {
    color: '#aaa',
    fontSize: 13,
    textAlign: 'center',
    paddingHorizontal: 16,
    lineHeight: 20,
  },
});

