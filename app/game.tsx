import { useRouter } from 'expo-router';

import { DEFAULT_RULES, createInitialState } from '@core/index';
import { GameScreen } from '@ui/screens/GameScreen';

/**
 * Gameplay route (M4.1 prototype).
 *
 * The route owns navigation and the starting position; the screen stays purely
 * presentational so it can be tested without a router.
 */
export default function GameRoute() {
  const router = useRouter();
  const state = createInitialState(DEFAULT_RULES);

  return <GameScreen state={state} onBack={() => router.back()} />;
}
