import { Animated, View } from 'react-native';
import { colorOf, isKing } from '@core/index';
import { Piece } from './Piece';
import { pieceDiameterForCell } from '../pieceLayout';
import type { Travel } from '../motion';
import { useLayoutEffect, useState } from 'react';
import { colors } from '@theme/index';

export function TravelLayer({
  travel: t,
  cellSize: c,
  done,
}: {
  travel: Travel;
  cellSize: number;
  done: () => void;
}) {
  const [progress] = useState(() => new Animated.Value(0));
  const duration = Math.min(235, 130 + t.distance * 15);
  useLayoutEffect(() => {
    let live = true;
    const finish = () => {
      if (live) {
        live = false;
        done();
      }
    };
    const safety = setTimeout(finish, duration + 200);
    const animation = Animated.timing(progress, { toValue: 1, duration, useNativeDriver: true });
    try {
      animation.start(finish);
    } catch {
      finish();
    }
    return () => {
      live = false;
      clearTimeout(safety);
      animation.stop();
    };
  }, [progress, duration, done]);
  const cell = {
    position: 'absolute',
    width: c,
    height: c,
    justifyContent: 'center',
    alignItems: 'center',
  } as const;
  const size = pieceDiameterForCell(c);
  const axis = (a: number, b: number) =>
    progress.interpolate({ inputRange: [0, 0.78, 1], outputRange: [a * c, b * c, b * c] });
  const reveal = progress.interpolate({ inputRange: [0, 0.75, 1], outputRange: [0, 0, 1] });
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ position: 'absolute', top: 0, left: 0, width: 12 * c, height: 12 * c }}
    >
      {t.removed.map(({ square, piece }) => (
        <Animated.View
          key={square}
          style={[
            cell,
            {
              left: (square % 12) * c,
              top: Math.floor(square / 12) * c,
              opacity: progress.interpolate({
                inputRange: [0, 0.45, 1],
                outputRange: [0.65, 0.55, 0],
              }),
            },
          ]}
        >
          <Piece color={colorOf(piece)!} king={isKing(piece)} size={size} />
        </Animated.View>
      ))}
      <Animated.View
        testID="moving-piece"
        style={[
          cell,
          {
            transform: [
              { translateX: axis(t.from % 12, t.to % 12) },
              { translateY: axis(Math.floor(t.from / 12), Math.floor(t.to / 12)) },
            ],
          },
        ]}
      >
        {t.promotion && (
          <Animated.View
            testID="promotion-glow"
            style={[
              cell,
              {
                borderRadius: c / 2,
                backgroundColor: colors.accent,
                opacity: progress.interpolate({
                  inputRange: [0, 0.55, 0.8, 1],
                  outputRange: [0, 0, 1, 0],
                }),
              },
            ]}
          />
        )}
        <Piece
          color={colorOf(t.piece)!}
          king={isKing(t.piece) || t.promotion}
          size={size}
          crownOpacity={t.promotion ? reveal : undefined}
        />
      </Animated.View>
    </View>
  );
}
