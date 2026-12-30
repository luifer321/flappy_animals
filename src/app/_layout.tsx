import { isRunningInExpoGo } from 'expo';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { getAdMobService } from '@/ads';

// iOS builds need the screen option to hide the status bar. Expo Go rejects it,
// and there the StatusBar component below does the job.
const statusBarOptions = isRunningInExpoGo() ? {} : { statusBarHidden: true };

export default function RootLayout() {
  useEffect(() => {
    void getAdMobService().initialize();
  }, []);

  return (
    <GestureHandlerRootView style={styles.root}>
      <Stack screenOptions={{ headerShown: false, gestureEnabled: false, ...statusBarOptions }} />
      <StatusBar hidden />
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
