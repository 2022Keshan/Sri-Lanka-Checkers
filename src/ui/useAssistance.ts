import { useMemo, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AccessibilityInfo, AppState } from 'react-native';
import type { Move } from '@core/index';
import type { GameSession } from '@state/gameSession';
import { chooseMove } from '../ai/computer';

export function useEnvironment() {
  const [foreground, setForeground] = useState(
    () => !['inactive', 'background'].includes(AppState.currentState ?? 'active'),
  );
  const [reduced, setReduced] = useState(true);
  useEffect(() => {
    let live = true;
    const app = AppState.addEventListener('change', (s) => setForeground(s === 'active'));
    const motion = AccessibilityInfo.addEventListener('reduceMotionChanged', (v) => {
      live = false;
      setReduced(v);
    });
    void AccessibilityInfo.isReduceMotionEnabled()
      ?.then((v) => {
        if (live) setReduced(v);
      })
      .catch(() => {});
    return () => {
      live = false;
      app.remove();
      motion?.remove();
    };
  }, []);
  return { foreground, reduced };
}

export function useHint(session: GameSession, enabled: boolean) {
  const [result, setResult] = useState<{ source: symbol; move: Move | null } | null>(null);
  const token = useRef(0);
  const allowed =
    enabled && session.engineState.status.kind === 'active' && !session.pendingPath.length;
  const scope = useMemo(
    () => Symbol(String(session.engineState.ply) + String(allowed)),
    [session, allowed],
  );
  const cancel = useCallback(() => {
    token.current++;
  }, []);
  useLayoutEffect(() => cancel, [scope, cancel]);
  const current = allowed && result?.source === scope ? result : null;
  const busy = current?.move === null;
  async function request() {
    if (!allowed || busy) return;
    const id = ++token.current;
    const cancelled = () => id !== token.current;
    setResult({ source: scope, move: null });
    const move = await chooseMove(session.engineState, 'Hard', { cancelled }).catch(() => null);
    if (!cancelled()) setResult(move ? { source: scope, move } : null);
  }
  return { busy, move: current?.move, request: allowed && !busy ? request : undefined };
}
