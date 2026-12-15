import { AppState } from 'react-native';
import { Redirect, useRouter, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { library, useLibrary } from '@state/library';
import type { Match } from '@state/persistence';
import { createGameSession } from '@state/gameSession';
import { useGameSession } from '@state/useGameSession';
import { GameScreen } from '@ui/screens/GameScreen';
import { useNavigationGuard } from '@ui/useNavigationGuard';
export default function GameRoute() {
  const { match, gameError } = useLibrary();
  return match ? <Play match={match} error={gameError} /> : <Redirect href="/" />;
}
function Play({ match, error }: { match: Match; error: string }) {
  const { settings } = useLibrary();
  const router = useRouter(),
    once = useNavigationGuard();
  const [focused, setFocused] = useState(false);
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      library.active(
        AppState.currentState !== 'background' && AppState.currentState !== 'inactive',
      );
      const listener = AppState.addEventListener('change', (s) => library.active(s === 'active'));
      return () => {
        listener.remove();
        library.active(false);
        setFocused(false);
        void library.flush();
      };
    }, []),
  );
  const { session, tapSquare, undo, restart, reply } = useGameSession(
    createGameSession(match.engine),
    library.commit,
    match.difficulty,
    match.computerSide,
    settings.haptics,
  );
  return (
    <GameScreen
      settings={settings}
      names={match.names}
      computerSide={match.computerSide}
      difficulty={match.difficulty}
      onReply={reply}
      saveError={error}
      focused={focused}
      session={session}
      onTapSquare={tapSquare}
      onUndo={undo}
      onRestart={restart}
      onOpenRules={once(() => router.push('/rules'))}
      onBack={once(() => {
        void library.flush();
        if (router.canGoBack()) router.back();
        else router.replace('/');
      })}
    />
  );
}
