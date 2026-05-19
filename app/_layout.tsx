import { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts, BebasNeue_400Regular } from '@expo-google-fonts/bebas-neue';
import {
  DMSans_400Regular,
  DMSans_500Medium,
  DMSans_700Bold,
} from '@expo-google-fonts/dm-sans';
import * as SplashScreen from 'expo-splash-screen';
import { AppProvider, useApp } from '@/context/AppContext';
import { COLORS } from '@/constants/theme';

SplashScreen.preventAutoHideAsync();

function RootLayoutNav() {
  const { currentUser, loading } = useApp();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;

    const first = segments[0] as string | undefined;
    const inAuthGroup    = first === 'login';
    const inOnboarding   = first === 'join';
    const inProtectedApp = first === '(tabs)' || first === 'admin' || first === 'event' || first === 'player';

    if (!currentUser && inProtectedApp) {
      router.replace('/login');
    } else if (currentUser && inAuthGroup) {
      router.replace('/(tabs)');
    } else if (currentUser && first === 'admin' && currentUser.role !== 'admin') {
      // Non-admins (parent/coach) can't access /admin even via direct URL.
      router.replace('/(tabs)');
    }
    // Onboarding (/join) is accessible signed-in OR signed-out — don't redirect.
  }, [currentUser, loading, segments]);

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: COLORS.navy },
        headerTintColor: COLORS.gold,
        headerTitleStyle: { fontFamily: 'BebasNeue_400Regular', fontSize: 22 },
        headerBackTitle: '',
        contentStyle: { backgroundColor: COLORS.navy },
      }}
    >
      <Stack.Screen name="login"        options={{ headerShown: false }} />
      <Stack.Screen name="join/index"   options={{ headerShown: false }} />
      <Stack.Screen name="(tabs)"       options={{ headerShown: false }} />
      <Stack.Screen name="player/[id]"  options={{ headerShown: false }} />
      <Stack.Screen name="event/[id]"   options={{ title: 'Event Details' }} />
      <Stack.Screen name="admin/index"  options={{ headerShown: false }} />
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    BebasNeue_400Regular,
    DMSans_400Regular,
    DMSans_500Medium,
    DMSans_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded) SplashScreen.hideAsync();
  }, [fontsLoaded]);

  if (!fontsLoaded) return null;

  return (
    <AppProvider>
      <StatusBar style="light" backgroundColor={COLORS.navy} />
      <RootLayoutNav />
    </AppProvider>
  );
}
