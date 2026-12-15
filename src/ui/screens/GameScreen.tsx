import { useHint, useEnvironment } from '../useAssistance';
import { defaults, type Names, type Settings } from '@state/settings';
import { sounds, useSoundEnabled } from '../../audio/sounds';
import { useMemo, useState, useEffect } from 'react';

import { useComputerTurn } from '@state/useComputerTurn';
import type { GameSessionController } from '@state/useGameSession';
import type { Difficulty } from '../../ai/computer';
import { BackHandler, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { Square } from '@core/index';
import { colors, layout, spacing, typography } from '@theme/index';

import { BOARD_FRAME_INSET, computeBoardMetrics } from '../boardLayout';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { GameBoard } from '../components/GameBoard';
import { GameControls, type ControlAction } from '../components/GameControls';
import { GameHeader } from '../components/GameHeader';
import { GameResultBanner } from '../components/GameResultBanner';
import { PlayerPanel } from '../components/PlayerPanel';
import { FeltBackdrop } from '../components/Texture';
import { buildGameView, type MessageTone } from '../gameViewModel';
import type { GameSession } from '@state/gameSession';

export interface GameScreenProps {
  settings?: Settings;
  readonly names?: Names;
  readonly computerSide?: keyof Names | undefined;
  readonly difficulty?: Difficulty | undefined;
  readonly onReply?: GameSessionController['reply'];
  readonly saveError?: string;
  readonly focused?: boolean;
  /** Complete gameplay session; the screen never creates or mutates it. */
  readonly session: GameSession;
  /** Reports the engine index of a tapped playable square. */
  readonly onTapSquare?: ((square: Square) => void) | undefined;
  /** Restores the previous completed position through the engine. */
  readonly onUndo?: (() => void) | undefined;
  /** Starts a fresh match after confirmation. */
  readonly onRestart?: (() => void) | undefined;
  readonly onOpenRules?: (() => void) | undefined;
  /** Returns to the home screen. */
  readonly onBack?: (() => void) | undefined;
}

const MESSAGE_COLOUR: Record<MessageTone, string> = {
  neutral: colors.textMuted,
  error: colors.danger,
  success: colors.success,
};

const MEMORY_NOTE = 'Completed turns save automatically on this device.';

/**
 * Fully playable two-player gameplay screen (M5).
 *
 * The screen is presentational: it paints the session's engine state and the
 * pre-computed highlight map, and forwards taps and control presses. Every rule
 * decision belongs to the engine, reached through the gameplay session.
 */
export function GameScreen({
  session,
  settings = defaults,
  names,
  difficulty,
  computerSide = 'ebony',
  onReply,
  saveError,
  focused,
  onTapSquare,
  onUndo,
  onRestart,
  onOpenRules,
  onBack,
}: GameScreenProps) {
  const enabled = useSoundEnabled();
  const { width } = useWindowDimensions();
  const thinking =
    !!difficulty &&
    session.engineState.turn === computerSide &&
    session.engineState.status.kind === 'active';
  const [restartVisible, setRestartVisible] = useState(false);
  const [leaveVisible, setLeaveVisible] = useState(false);
  const { foreground, reduced } = useEnvironment();
  const available = !!focused && foreground && !restartVisible && !leaveVisible;
  const motion = available && settings.animations && !settings.reducedMotion && !reduced;
  const hint = useHint(session, available && settings.hints && !thinking);
  const frame = useComputerTurn(
    session.engineState,
    difficulty,
    !!focused && !leaveVisible && !restartVisible,
    onReply,
    computerSide,
    settings.haptics,
  );
  const presentation = useMemo(
    () =>
      frame
        ? {
            ...session,
            selected: frame.move.from,
            chainFrom: frame.move.from,
            pendingPath: frame.move.path.slice(0, frame.step),
          }
        : session,
    [session, frame],
  );
  const view = useMemo(() => buildGameView(presentation, thinking), [presentation, thinking]);
  const openingOnly = difficulty && computerSide === 'ivory' && session.engineState.ply <= 1;

  // First-frame estimate before the slot reports its real size.
  const fallback = computeBoardMetrics({
    availableWidth: width - 6,
    availableHeight: width,
    boardSize: view.geometry.size,
    frameInset: BOARD_FRAME_INSET,
  });
  const [cellSize, setCellSize] = useState(fallback.cellSize);

  const active = view.status.kind === 'active';
  const matchInProgress = active && (session.engineState.ply > 0 || view.chainActive);

  const requestLeave = () => {
    if (matchInProgress) {
      setLeaveVisible(true);
      return;
    }
    onBack?.();
  };

  useEffect(() => {
    if (!focused) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      requestLeave();
      return true;
    });
    return () => sub.remove();
  });
  const actions: readonly ControlAction[] = [
    {
      key: 'undo',
      label: 'Undo',
      onPress: view.canUndo && !openingOnly && (thinking || !view.chainActive) ? onUndo : undefined,
    },
    {
      key: 'restart',
      label: 'Restart',
      onPress: onRestart === undefined ? undefined : () => setRestartVisible(true),
    },
    { key: 'hint', label: 'Hint', onPress: hint.request },
    { key: 'rules', label: 'Rules', onPress: onOpenRules },
    {
      key: 'sound',
      label: enabled ? 'Mute sound' : 'Enable sound',
      muted: !enabled,
      onPress: sounds.toggle,
    },
    { key: 'menu', label: 'Menu', onPress: onBack === undefined ? undefined : requestLeave },
  ];

  return (
    <SafeAreaView style={styles.safeArea}>
      <FeltBackdrop />
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <GameHeader
          onBack={onBack === undefined ? undefined : requestLeave}
          onOpenRules={onOpenRules}
        />

        <PlayerPanel
          color="ebony"
          name={names?.ebony}
          piecesRemaining={view.ebony.remaining}
          captured={view.ebony.captured}
          isActive={active && view.turn === 'ebony'}
        />

        {view.result === null ? (
          <Text
            testID="game-message"
            accessibilityRole="alert"
            style={[styles.message, { color: MESSAGE_COLOUR[view.message.tone] }]}
            maxFontSizeMultiplier={layout.maxFontScale}
          >
            {thinking
              ? 'Computer is thinking…'
              : hint.busy
                ? 'Analyzing…'
                : hint.move
                  ? 'Hint · ' +
                    [hint.move.from, ...hint.move.path]
                      .map((s) => view.geometry.name(s))
                      .join(' → ')
                  : view.message.text}
          </Text>
        ) : null}

        <View
          testID="board-slot"
          style={styles.boardSlot}
          onLayout={({ nativeEvent }) => {
            const next = computeBoardMetrics({
              availableWidth: nativeEvent.layout.width,
              availableHeight: nativeEvent.layout.width,
              boardSize: view.geometry.size,
            }).cellSize;
            if (next !== cellSize) {
              setCellSize(next);
            }
          }}
        >
          <GameBoard
            presentation={motion ? presentation : undefined}
            hint={hint.move}
            computerLast={!!difficulty && view.turn !== computerSide}
            board={view.board}
            geometry={view.geometry}
            cellSize={cellSize}
            highlights={view.highlights}
            onSquarePress={active && !thinking ? onTapSquare : undefined}
            disabled={!active || thinking}
          />
        </View>

        <PlayerPanel
          color="ivory"
          name={names?.ivory}
          piecesRemaining={view.ivory.remaining}
          captured={view.ivory.captured}
          isActive={active && view.turn === 'ivory'}
        />

        {view.result === null ? null : (
          <GameResultBanner
            celebrate={
              motion && !!view.result.winner && (!difficulty || view.result.winner !== computerSide)
            }
            result={
              !view.result.winner
                ? view.result
                : {
                    ...view.result,
                    detail:
                      (difficulty
                        ? view.result.winner === computerSide
                          ? 'Computer wins. Try again! '
                          : 'You win! '
                        : names
                          ? names[view.result.winner] + ' wins. '
                          : '') + view.result.detail,
                  }
            }
            onPlayAgain={() => onRestart?.()}
            onMenu={() => onBack?.()}
          />
        )}

        <GameControls actions={actions} />

        <Text testID="game-note" style={styles.note} maxFontSizeMultiplier={layout.maxFontScale}>
          {saveError ||
            (view.chainActive && !thinking
              ? 'Finish this capture to save the turn.'
              : active
                ? difficulty
                  ? 'Player vs Computer · ' + difficulty + ' · Autosave'
                  : MEMORY_NOTE
                : 'Match complete.')}
        </Text>
      </ScrollView>

      <ConfirmDialog
        visible={restartVisible}
        title="Restart match?"
        message="The current match will be restarted and its history cleared. This cannot be undone."
        confirmLabel="Restart"
        onConfirm={() => {
          setRestartVisible(false);
          onRestart?.();
        }}
        onCancel={() => setRestartVisible(false)}
        testID="restart-dialog"
      />

      <ConfirmDialog
        visible={leaveVisible}
        title="Leave match?"
        message={
          saveError ||
          (view.chainActive && !thinking
            ? 'Your last completed turn is saved. You’ll replay this capture from the start.'
            : 'Your completed turns will be saved. Choose Continue Game to return.')
        }
        confirmLabel="Leave"
        onConfirm={() => {
          setLeaveVisible(false);
          onBack?.();
        }}
        onCancel={() => setLeaveVisible(false)}
        testID="leave-dialog"
      />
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
    paddingHorizontal: 3,
    justifyContent: 'center',
    paddingVertical: spacing.xs,
    gap: spacing.xs,
  },
  message: {
    backgroundColor: colors.backgroundDeep,
    borderRadius: 10,
    alignSelf: 'center',
    paddingVertical: 2,
    fontSize: typography.caption,
    lineHeight: 17,
    textAlign: 'center',
    paddingHorizontal: spacing.sm,
  },
  boardSlot: {
    flexShrink: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  note: {
    color: colors.textMuted,
    fontSize: typography.micro,
    letterSpacing: 0.3,
    textAlign: 'center',
    paddingHorizontal: spacing.xs,
  },
});
