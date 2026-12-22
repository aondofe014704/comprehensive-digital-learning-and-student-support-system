import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Audio, AVPlaybackStatus } from 'expo-av';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  uri: string;
  title?: string;
};

function formatTime(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

export function AudioPlayer({ uri, title }: Props) {
  const theme = useTheme();
  const soundRef = useRef<Audio.Sound | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [positionMs, setPositionMs] = useState(0);
  const [durationMs, setDurationMs] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const onPlaybackStatusUpdate = useCallback((status: AVPlaybackStatus) => {
    if (!status.isLoaded) return;
    setIsPlaying(status.isPlaying);
    setPositionMs(status.positionMillis ?? 0);
    if (status.durationMillis) setDurationMs(status.durationMillis);
    if (status.didJustFinish) {
      setIsPlaying(false);
      setPositionMs(0);
    }
  }, []);

  useEffect(() => {
    let sound: Audio.Sound;

    async function load() {
      try {
        await Audio.setAudioModeAsync({ playsInSilentModeIOS: true });
        const { sound: s } = await Audio.Sound.createAsync(
          { uri },
          { shouldPlay: false },
          onPlaybackStatusUpdate,
        );
        sound = s;
        soundRef.current = s;
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : 'Failed to load audio');
      } finally {
        setLoading(false);
      }
    }

    load();

    return () => {
      sound?.unloadAsync();
    };
  }, [uri, onPlaybackStatusUpdate]);

  const togglePlay = async () => {
    if (!soundRef.current) return;
    if (isPlaying) {
      await soundRef.current.pauseAsync();
    } else {
      await soundRef.current.playAsync();
    }
  };

  const progress = durationMs > 0 ? positionMs / durationMs : 0;

  return (
    <View style={[styles.container, { backgroundColor: theme.backgroundElement }]}>
      {title ? (
        <Text style={[styles.title, { color: theme.text }]} numberOfLines={1}>
          {title}
        </Text>
      ) : null}

      {error ? (
        <Text style={styles.error}>{error}</Text>
      ) : (
        <View style={styles.row}>
          <Pressable onPress={togglePlay} disabled={loading} style={styles.playButton} accessibilityLabel={isPlaying ? 'Pause' : 'Play'}>
            {loading ? (
              <ActivityIndicator size="small" color="#4F46E5" />
            ) : (
              <Text style={styles.playIcon}>{isPlaying ? '⏸' : '▶️'}</Text>
            )}
          </Pressable>

          <View style={styles.progressWrapper}>
            <View style={styles.progressBar}>
              <View style={[styles.progressFill, { flex: progress }]} />
              <View style={{ flex: 1 - progress }} />
            </View>
            <Text style={[styles.time, { color: theme.textSecondary }]}>
              {formatTime(positionMs)} / {formatTime(durationMs)}
            </Text>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 10,
    padding: Spacing.two,
  },
  title: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: Spacing.one,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  playButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#4F46E5',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.two,
  },
  playIcon: {
    fontSize: 16,
  },
  progressWrapper: {
    flex: 1,
  },
  progressBar: {
    flexDirection: 'row',
    height: 4,
    borderRadius: 2,
    backgroundColor: '#D1D5DB',
    overflow: 'hidden',
    marginBottom: 4,
  },
  progressFill: {
    backgroundColor: '#4F46E5',
  },
  time: {
    fontSize: 11,
  },
  error: {
    color: '#EF4444',
    fontSize: 12,
  },
});
