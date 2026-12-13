import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { GameState } from '@core/index';
import { colors, spacing, typography } from '@theme/index';

import { GameBoard } from '../components/GameBoard';
import { GameControls, type ControlAction } from '../components/GameControls';
import { GameHeader } from '../components/GameHeader';
import { PieceShowcase } from '../components/PieceShowcase';
import { PlayerPanel } from '../components/PlayerPanel';
import { FeltBackdrop } from '../components/Texture';
import { BOARD_FRAME_INSET, computeBoardMetrics } from '../boardLayout';
import { buildBoardViewModel } from '../viewModel';

export interface GameScreenProps {
  /** Current engine state. The screen never creates a position on its own. */
  readonly state: GameState;
  readonly onBack?: (() => void) | undefined;
  readonly onOpenRules?: (() => void) | undefined;
}

const CONTROLS_NOTE = 'Controls unlock in later M4 steps · this screen is a visual prototype';

/**
 * Gameplay screen prototype (M4.1, restyled in M4.1-R2).
 *
 * Renders the real engine starting position, player panels and the wooden
 * traditional visual language. Selection, legal-move highlighting and the
 * controls are deliberately not interactive yet. The layout keeps chrome
 * compact so the board receives the largest practical share of the screen.
 */
export function GameScreen({ state, onBack, onOpenRules }: GameScreenProps) {
  const { width, height } = useWindowDimensions();
  const view = useMemo(() => buildBoardViewModel(state), [state]);

  // First-frame estimate before the slot reports its real size.
  const fallback = computeBoardMetrics({
    availableWidth: width - spacing.md * 2,
    availableHeight: height * 0.5,
    boardSize: view.geometry.size,
    frameInset: BOARD_FRAME_INSET,
  });
  const [cellSize, setCellSize] = useState(fallback.cellSize);

  const actions: readonly ControlAction[] = [
    { key: 'undo' as const, label: 'Undo' },
    { key: 'restart' as const, label: 'Restart' },
    { key: 'rules' as const, label: 'Rules', onPress: onOpenRules },
    { key: 'menu' as const, label: 'Menu', onPress: onBack },
  ];

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <FeltBackdrop />
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <GameHeader onBack={onBack} onOpenRules={onOpenRules} />

        <PlayerPanel
          color="ebony"
          piecesRemaining={view.ebony.remaining}
          captured={view.ebony.captured}
          isActive={state.turn === 'ebony'}
        />

        <View
          testID="board-slot"
          style={styles.boardSlot}
          onLayout={({ nativeEvent }) => {
            const next = computeBoardMetrics({
              availableWidth: nativeEvent.layout.width,
              availableHeight: nativeEvent.layout.height,
              boardSize: view.geometry.size,
            }).cellSize;
            if (next !== cellSize) {
              setCellSize(next);
            }
          }}
        >
          <GameBoard
            board={state.board}
            geometry={view.geometry}
            cellSize={cellSize}
            readOnly
          />
        </View>

        <PlayerPanel
          color="ivory"
          piecesRemaining={view.ivory.remaining}
          captured={view.ivory.captured}
          isActive={state.turn === 'ivory'}
        />

        <PieceShowcase />

        <GameControls actions={actions} note={CONTROLS_NOTE} />

        <View style={styles.footer}>
          <Text testID="board-summary" style={styles.footerText}>
            {`${view.geometry.size} × ${view.geometry.size} board · ${view.ivory.remaining} ivory · ${view.ebony.remaining} ebony`}
          </Text>
          <Text testID="prototype-tag" style={styles.footerTag}>
            Visual prototype · R2 wooden theme
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    gap: spacing.xs + 2,
  },
  boardSlot: {
    flex: 1,
    minHeight: 120,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    alignItems: 'center',
    gap: 1,
  },
  footerText: {
    color: colors.textMuted,
    fontSize: typography.micro,
    letterSpacing: 0.4,
    textAlign: 'center',
  },
  footerTag: {
    color: colors.accentMuted,
    fontSize: typography.micro,
    letterSpacing: 0.8,
    textAlign: 'center',
    textTransform: 'uppercase',
  },
});
