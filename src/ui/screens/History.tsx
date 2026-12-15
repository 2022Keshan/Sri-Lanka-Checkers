import { useEffect, useState, useMemo } from 'react';
import { View, Text, Pressable, FlatList, BackHandler } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, spacing } from '@theme/index';
import { Action, Page, s } from './Preferences';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { levels } from '../../ai/computer';
import { limit, type Result } from '@state/history';
import { statistics } from '@state/stats';
import { unpack } from '@state/replay';
import { defaults, type Settings } from '@state/settings';
import { Replay } from './Replay';

const local = 'Local Multiplayer',
  computer = 'Player vs Computer';
const policy =
  'Only the latest ' +
  limit +
  ' completed matches stay on this device. Statistics use retained matches only.';
const mode = (r: Result) => (r.difficulty ? computer + ' · ' + r.difficulty : local);
const time = (ms: number) => {
  const seconds = Math.floor(ms / 1000);
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map((v) => String(v).padStart(2, '0'))
    .join(':');
};
const reasons = {
  'all-captured': 'All opposing pieces captured',
  'no-moves': 'No legal moves',
  'king-only': 'Only kings remain',
  'quiet-moves': 'Quiet move limit reached',
};
function Summary({ row: r }: { row: Result }) {
  const loss = r.computer && r.winner === r.computer;
  return (
    <>
      <Text style={s.body}>{mode(r)}</Text>
      <Text style={s.heading}>
        {r.names.ivory} vs {r.names.ebony}
      </Text>
      <Text
        style={[
          s.link,
          { color: loss ? colors.danger : r.winner ? colors.accent : colors.textMuted },
        ]}
      >
        {r.winner ? r.names[r.winner] + ' wins · ' + defaults.names[r.winner] : 'Draw'}
      </Text>
      <Text style={s.body}>
        {new Date(r.finished).toLocaleString()} · {time(r.duration)}
      </Text>
    </>
  );
}
type ListProps = { rows: Result[]; error: string; back: () => void };
export function History({
  rows,
  error,
  back,
  settings,
  remove,
  clear,
}: ListProps & { settings: Settings; remove: (id: string) => void; clear: () => void }) {
  const [filter, select] = useState('All matches'),
    [id, open] = useState(''),
    [playing, play] = useState(false),
    [confirm, ask] = useState(false);
  const row = rows.find((r) => r.id === id);
  const frames = useMemo(() => row && unpack(row), [row]);
  useEffect(() => {
    if (!row) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (playing) play(false);
      else open('');
      return true;
    });
    return () => sub.remove();
  }, [row, playing]);
  if (row && playing && frames)
    return <Replay frames={frames} settings={settings} exit={() => play(false)} />;
  const dialog = (
    <ConfirmDialog
      visible={confirm}
      title={row ? 'Delete this match?' : 'Clear all history?'}
      message="This permanently removes the selected results and updates statistics. Your current game and settings stay safe."
      confirmLabel={row ? 'Delete' : 'Clear all'}
      onCancel={() => ask(false)}
      onConfirm={() => {
        ask(false);
        if (row) remove(row.id);
        else clear();
        open('');
      }}
    />
  );
  if (row)
    return (
      <Page title="Match details" back={() => open('')}>
        <View style={s.card}>
          <Summary row={row} />
          <Text style={s.body}>Started {new Date(row.created).toLocaleString()}</Text>
          <Text style={s.body}>
            {row.turns} turns · {reasons[row.reason]}
          </Text>
          {(['ivory', 'ebony'] as const).map((side) => (
            <View key={side} style={s.later}>
              <Text style={s.heading}>
                {defaults.names[side]} · {row.names[side]}
              </Text>
              <Text style={s.body}>
                {row.captured[side]} captured · {row.remaining[side]} remaining
              </Text>
            </View>
          ))}
        </View>
        {frames ? (
          <Action primary label="Replay" run={() => play(true)} />
        ) : (
          <Text style={s.body}>Replay unavailable. The saved moves are missing or invalid.</Text>
        )}
        <Action label="Delete match" run={() => ask(true)} />
        {dialog}
      </Page>
    );
  const data = rows.filter(
    (r) =>
      filter === 'All matches' ||
      filter === (r.computer ? computer : local) ||
      filter === r.difficulty,
  );
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <FlatList
        contentContainerStyle={s.page}
        data={data}
        keyExtractor={(r) => r.id}
        initialNumToRender={6}
        ListHeaderComponent={
          <View style={{ gap: spacing.sm }}>
            <Pressable accessibilityRole="button" onPress={back} style={s.back}>
              <Text style={s.link}>Back</Text>
            </Pressable>
            <Text style={s.title} accessibilityRole="header">
              History
            </Text>
            <Text style={s.body}>{policy}</Text>
            {!!error && <Text style={s.body}>{error}</Text>}
            <View style={s.options}>
              {['All matches', local, computer, ...levels].map((f) => (
                <Pressable
                  key={f}
                  accessibilityRole="button"
                  accessibilityState={{ selected: f === filter }}
                  onPress={() => select(f)}
                  style={[
                    s.button,
                    { backgroundColor: f === filter ? colors.accent : colors.backgroundDeep },
                  ]}
                >
                  <Text style={f === filter ? s.action : s.body}>{f}</Text>
                </Pressable>
              ))}
            </View>
            {!!rows.length && (
              <Pressable accessibilityRole="button" style={s.back} onPress={() => ask(true)}>
                <Text style={s.link}>Clear history</Text>
              </Pressable>
            )}
          </View>
        }
        ListEmptyComponent={
          <Text style={s.body}>
            {rows.length
              ? 'No matches for this filter.'
              : 'Finish your first match to see it here.'}
          </Text>
        }
        renderItem={({ item }) => (
          <Pressable accessibilityRole="button" style={s.card} onPress={() => open(item.id)}>
            <Summary row={item} />
          </Pressable>
        )}
      />
      {dialog}
    </SafeAreaView>
  );
}
function Performance({
  rows,
  title,
  full = false,
}: {
  rows: Result[];
  title: string;
  full?: boolean;
}) {
  const x = statistics(rows);
  return (
    <View style={s.card}>
      <Text style={s.heading}>{title}</Text>
      <Text style={s.link}>
        {Number(x.rate.toFixed(1))}% wins · {x.played} played
      </Text>
      <View style={{ height: spacing.xs, backgroundColor: colors.backgroundDeep }}>
        <View style={{ height: '100%', width: `${x.rate}%`, backgroundColor: colors.accent }} />
      </View>
      <Text style={s.body}>
        {x.wins} wins · {x.losses} losses · {x.draws} draws
      </Text>
      {full && (
        <>
          <Text style={s.body}>
            Winning streak · {x.current} current · {x.longest} best
          </Text>
          <Duration stats={x} />
        </>
      )}
    </View>
  );
}
function Duration({ stats: x }: { stats: ReturnType<typeof statistics> }) {
  return (
    <Text style={s.body}>
      Average {time(x.average)} · Total {time(x.total)}
    </Text>
  );
}
export function Statistics({ rows, error, back }: ListProps) {
  const ai = rows.filter((r) => r.computer),
    x = statistics(rows.filter((r) => !r.computer));
  return (
    <Page title="Statistics" back={back}>
      {!!error && <Text style={s.body}>{error}</Text>}
      <Text style={s.body}>
        {policy} Your win rate counts wins divided by completed computer games, including draws.
      </Text>
      <Performance title={computer} rows={ai} full />
      {levels.map((level) => (
        <Performance key={level} title={level} rows={ai.filter((r) => r.difficulty === level)} />
      ))}
      <View style={s.card}>
        <Text style={s.heading}>{local}</Text>
        <Text style={s.link}>
          {x.played} completed · {x.draws} draws
        </Text>
        <Text style={s.body}>
          Ivory wins {x.ivory} · Ebony wins {x.ebony}
        </Text>
        <Duration stats={x} />
      </View>
    </Page>
  );
}
