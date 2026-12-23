import { useEffect, useState } from 'react';
import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import { Stack, router } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useColorScheme } from 'react-native';

import { AuthProvider, useAuth } from '@/context/AuthContext';
import { NotificationProvider } from '@/context/NotificationContext';

SplashScreen.preventAutoHideAsync();

function RootNavigator() {
  const systemScheme = useColorScheme();
  // On web, useColorScheme() returns null during SSR.
  // We delay reading it until the client has mounted to avoid
  // the server/client background-color hydration mismatch.
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);
  const colorScheme = mounted ? systemScheme : 'light';
  const { session, role, loading } = useAuth();

  useEffect(() => {
    if (loading) return;
    SplashScreen.hideAsync();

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
    } else if (session && role === null) {
      // Session exists but profile/role not loaded yet — default to student dashboard.
      // This covers the brief window after signup before the trigger fires.
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      router.replace('/(student)/dashboard' as any);
    }
  }, [session, role, loading]);

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack screenOptions={{ headerShown: false }} />
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <NotificationProvider>
        <RootNavigator />
      </NotificationProvider>
    </AuthProvider>
  );
}
