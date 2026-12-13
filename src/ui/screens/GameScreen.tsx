import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { GameState } from '@core/index';
import { colors, spacing, typography } from '@theme/index';

import { GameBoard } from '../components/GameBoard';
import { GameControls, type ControlAction } from '../components/GameControls';
import { GameHeader } from '../components/GameHeader';
import { PieceShowcase } from '../components/PieceShowcase';
import { PlayerPanel } from '../components/PlayerPanel';
import { buildBoardViewModel } from '../viewModel';

export interface GameScreenProps {
  /** Current engine state. The screen never creates a position on its own. */
  readonly state: GameState;
  readonly onBack?: (() => void) | undefined;
  readonly onOpenRules?: (() => void) | undefined;
}

const CONTROLS_NOTE = 'Controls unlock in later M4 steps · this screen is a visual prototype';

/**
 * Gameplay screen prototype (M4.1).
 *
 * Renders the real engine starting position, player panels and the approved
 * visual language. Selection, legal-move highlighting and the controls are
 * deliberately not interactive yet.
 */
export function GameScreen({ state, onBack, onOpenRules }: GameScreenProps) {
  const { width, height } = useWindowDimensions();
  const view = buildBoardViewModel(state);

  const fallbackCell = Math.max(
    1,
    Math.floor(
      Math.min(width - spacing.md * 2 - spacing.xs * 2, height * 0.5) / view.geometry.size,
    ),
  );
  const [cellSize, setCellSize] = useState(fallbackCell);

  const actions: readonly ControlAction[] = [
    { key: 'undo' as const, label: 'Undo' },
    { key: 'restart' as const, label: 'Restart' },
    { key: 'rules' as const, label: 'Rules', onPress: onOpenRules },
    { key: 'menu' as const, label: 'Menu', onPress: onBack },
  ];

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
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
            const available = Math.min(
              nativeEvent.layout.width - spacing.xs * 2,
              nativeEvent.layout.height - spacing.xs * 2,
            );
            const next = Math.max(1, Math.floor(available / view.geometry.size));
            if (next !== cellSize) {
              setCellSize(next);
            }
          }}
        >
          <GameBoard board={state.board} geometry={view.geometry} cellSize={cellSize} />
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
            Visual prototype · M4.1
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
    paddingVertical: spacing.sm,
    gap: spacing.sm,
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
