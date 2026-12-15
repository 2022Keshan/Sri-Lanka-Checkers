import { Platform, Vibration } from 'react-native';
import type { Cue } from './sounds';
// Android supports short pulses. iOS Vibration uses a long fixed buzz.
export function tactile(enabled: boolean, events: readonly Cue[], platform: string = Platform.OS) {
  if (!enabled || platform !== 'android') return;
  const duration =
    events.includes('promotion') || events.includes('victory')
      ? 38
      : events.includes('capture') || events.includes('jump')
        ? 23
        : events.includes('illegal')
          ? 14
          : events.includes('move') || events.includes('select')
            ? 9
            : 0;
  if (duration)
    try {
      Vibration.vibrate(duration);
    } catch {
      /* Missing native vibration support must not affect play. */
    }
}
