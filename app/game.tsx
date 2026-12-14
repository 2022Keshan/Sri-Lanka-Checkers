import { useRouter } from 'expo-router';

import { useGameSession } from '@state/useGameSession';
import { GameScreen } from '@ui/screens/GameScreen';

/**
 * Gameplay route (M5).
 *
 * The session owns the engine state and all rule decisions. This route only
 * supplies navigation: rules open on top of the current match, so returning
 * preserves the position and any capture chain in progress.
 */
export default function GameRoute() {
  const router = useRouter();
  const { session, tapSquare, undo, restart } = useGameSession();

  return (
    <GameScreen
      session={session}
      onTapSquare={tapSquare}
      onUndo={undo}
      onRestart={restart}
      onOpenRules={() => router.push('/rules')}
      onBack={() => router.back()}
    />
  );
}
