import { useEffect } from 'react';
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
  useEffect(() => sounds.preload((cue) => createAudioPlayer(clips[cue])), []);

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
