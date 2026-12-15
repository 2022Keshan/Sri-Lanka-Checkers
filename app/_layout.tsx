import { bindSound } from '@state/bindSound';
import { useEffect } from 'react';
import { AppState, Text, View } from 'react-native';
import { library, useLibrary } from '@state/library';
import { createAudioPlayer } from 'expo-audio';
import { sounds } from '../src/audio/sounds';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { colors } from '@theme/index';

const clips = {
  select: require('../assets/sounds/select.wav'),
  move: require('../assets/sounds/move.wav'),
  capture: require('../assets/sounds/capture.wav'),
  jump: require('../assets/sounds/jump.wav'),
  promotion: require('../assets/sounds/promotion.wav'),
  victory: require('../assets/sounds/victory.wav'),
  draw: require('../assets/sounds/draw.wav'),
  button: require('../assets/sounds/button.wav'),
  illegal: require('../assets/sounds/illegal.wav'),
};
export default function RootLayout() {
  const { ready } = useLibrary();
  useEffect(() => {
    const disconnect = bindSound(library, sounds);
    void library.load();
    const sub = AppState.addEventListener('change', (status) => {
      if (status !== 'active') void library.flush();
    });
    return () => {
      disconnect();
      sub.remove();
    };
  }, []);
  useEffect(
    () => (ready ? sounds.preload((cue) => createAudioPlayer(clips[cue])) : undefined),
    [ready],
  );
  if (!ready)
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: colors.background,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Text accessibilityRole="alert" style={{ color: colors.text }}>
          Checking saved game…
        </Text>
      </View>
    );

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      />
    </SafeAreaProvider>
  );
}
