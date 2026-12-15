import { useState, useEffect } from 'react';
import { View, Text, useWindowDimensions } from 'react-native';
import { board, spacing } from '@theme/index';
import { createGeometry, DEFAULT_RULES } from '@core/index';
import type { GameSession } from '@state/gameSession';
import { defaults, type Settings } from '@state/settings';
import { useEnvironment } from '../useAssistance';
import { GameBoard } from '../components/GameBoard';
import { buildHighlights } from '../gameViewModel';
import { Page, Action, s } from './Preferences';

const geometry = createGeometry(DEFAULT_RULES);
export function Replay({
  frames,
  settings,
  exit,
}: {
  frames: GameSession[];
  settings: Settings;
  exit: () => void;
}) {
  const [turn, set] = useState(0),
    [playing, play] = useState(false);
  const { foreground, reduced } = useEnvironment();
  const { width } = useWindowDimensions();
  const last = frames.length - 1,
    frame = frames[turn]!,
    move = frame.lastMove;
  useEffect(() => {
    if (!playing) return;
    if (!foreground || turn === last) return;
    const timer = setTimeout(() => {
      set(turn + 1);
      if (turn + 1 === last) play(false);
    }, 1300);
    return () => clearTimeout(timer);
  }, [playing, turn, last, foreground]);
  function seek(n: number) {
    play(false);
    set(Math.max(0, Math.min(last, n)));
  }
  const motion = foreground && settings.animations && !settings.reducedMotion && !reduced;
  return (
    <Page title="Replay" back={exit}>
      <Text style={s.heading}>
        Turn {turn} of {last} ·{' '}
        {turn === last ? 'Final position' : defaults.names[frame.engineState.turn] + ' to move'}
      </Text>
      <View style={{ alignSelf: 'center' }}>
        <GameBoard
          readOnly
          geometry={geometry}
          cellSize={Math.floor(
            (Math.min(520, width) - 2 * (spacing.md + board.frameInset)) / geometry.size,
          )}
          board={frame.engineState.board}
          highlights={buildHighlights(frame, true)}
          presentation={motion ? frame : undefined}
        />
      </View>
      {move && (
        <Text style={s.body}>
          {[move.from, ...move.path].map((sq) => geometry.name(sq)).join(' → ')}
        </Text>
      )}
      <View style={s.options}>
        {(['First', 'Previous', 'Next', 'Final'] as const).map((label, i) => (
          <View key={label} style={{ flexGrow: 1 }}>
            <Action label={label} run={() => seek([0, turn - 1, turn + 1, last][i]!)} />
          </View>
        ))}
      </View>
      <Action
        primary
        label={playing ? 'Pause' : 'Play'}
        run={() => {
          if (turn === last) set(0);
          play(!playing);
        }}
      />
      <Action label="Exit replay" run={exit} />
    </Page>
  );
}
