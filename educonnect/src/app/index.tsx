import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '@/context/AuthContext';

export default function IndexScreen() {
  const { session, role, loading } = useAuth();

  useEffect(() => {
    if (loading) return;

    const timer = setTimeout(() => {
      if (!session) {
        router.replace('/(auth)/login');
      } else if (role === 'student') {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        router.replace('/(student)/dashboard' as any);
      } else if (role === 'teacher') {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        router.replace('/(teacher)/dashboard' as any);
      } else if (role === 'admin') {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        router.replace('/(admin)/dashboard' as any);
      } else {
        router.replace('/(auth)/login');
      }
    }, 1500);

    return () => clearTimeout(timer);
  }, [session, role, loading]);

  return (
    <View style={styles.container}>
      <Text style={styles.logo}>EduConnect</Text>
      <Text style={styles.tagline}>Learn. Grow. Succeed.</Text>
      <ActivityIndicator size="large" color="#6C63FF" style={styles.spinner} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
    gap: 12,
  },
  logo: {
    fontSize: 36,
    fontWeight: '800',
    color: '#6C63FF',
    letterSpacing: -0.5,
  },
  tagline: {
    fontSize: 16,
    color: '#888',
    marginBottom: 8,
  },
  spinner: {
    marginTop: 16,
  },
});
