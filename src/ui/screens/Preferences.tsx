import { useState, type ReactNode } from 'react';
import { levels, type Difficulty } from '../../ai/computer';
import { Pressable, Text, View, TextInput, ScrollView, StyleSheet, Switch } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, wood, spacing, control, radius, layout, typography, fonts } from '@theme/index';
import { RULE_SET_VERSION } from '@core/index';
import { withClick } from '../../audio/sounds';
import { defaults, cleanNames, nameLimit, type Names, type Settings } from '@state/settings';
import type { Mode } from '@state/persistence';
import { ConfirmDialog } from '../components/ConfirmDialog';

export function Page({
  title,
  back,
  children,
}: {
  title: string;
  back: () => void;
  children: ReactNode;
}) {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={s.page}
      >
        <Pressable accessibilityRole="button" onPress={withClick(back)} style={s.back}>
          <Text style={s.link}>Back</Text>
        </Pressable>
        <Text accessibilityRole="header" style={s.title}>
          {title}
        </Text>
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}
export function Action({
  label,
  run,
  primary = false,
}: {
  label: string;
  run: () => void;
  primary?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={withClick(run)}
      style={({ pressed }) => [
        s.button,
        { backgroundColor: pressed ? control.amber : primary ? control.primary : colors.accent },
      ]}
    >
      <Text style={s.action}>{label}</Text>
    </Pressable>
  );
}
function NameFields({
  names,
  change,
  prefix,
  computer = false,
  computerSide = 'ebony',
}: {
  computer?: boolean;
  computerSide?: keyof Names | undefined;
  names: Names;
  change: (n: Names) => void;
  prefix: string;
}) {
  return (
    <>
      {(['ivory', 'ebony'] as const)
        .filter((side) => !computer || side !== computerSide)
        .map((side) => (
          <View key={side}>
            <Text style={s.body}>
              {computer
                ? 'Your name'
                : side === 'ivory'
                  ? 'Player 1 · Ivory · moves first'
                  : 'Player 2 · Ebony'}
            </Text>
            <TextInput
              accessibilityLabel={prefix + ' ' + defaults.names[side]}
              value={names[side]}
              placeholder={defaults.names[side]}
              placeholderTextColor={wood.walnutLight}
              maxLength={nameLimit}
              style={s.input}
              onChangeText={(v) => change({ ...names, [side]: v })}
            />
          </View>
        ))}
    </>
  );
}
const modes: Record<Mode, [string, string]> = {
  local: ['Local Multiplayer', 'Play against another person on the same device.'],
  computer: ['Player vs Computer', 'Challenge a computer opponent at different difficulty levels.'],
  online: ['Online Multiplayer', 'Play against other players online.'],
};
export function ModesScreen({
  initial,
  replace,
  start,
  back,
}: {
  initial: Names;
  replace: boolean;
  start: (names: Names, difficulty?: Difficulty, computerSide?: keyof Names) => void;
  back: () => void;
}) {
  const [names, setNames] = useState(initial);
  const [confirm, setConfirm] = useState(false);
  const [computer, setComputer] = useState(false);
  const [difficulty, setDifficulty] = useState<Difficulty>('Medium');
  const [colour, setColour] = useState('Ivory');
  const begin = () => {
    const players = cleanNames(names);
    if (!computer) return start(players);
    if (colour === 'Ebony' || (colour === 'Random' && Math.random() < 0.5)) {
      return start(
        {
          ivory: 'Computer',
          ebony: players.ivory === defaults.names.ivory ? defaults.names.ebony : players.ivory,
        },
        difficulty,
        'ivory',
      );
    }
    return start({ ...players, ebony: 'Computer' }, difficulty);
  };
  const mode = computer ? 'computer' : 'local';
  function option(label: string, selected: boolean, choose: () => void) {
    return (
      <Pressable
        key={label}
        accessibilityLabel={label}
        accessibilityRole="radio"
        accessibilityState={{ checked: selected }}
        onPress={withClick(choose)}
        style={({ pressed }) => [
          s.button,
          {
            flexGrow: 1,
            flexBasis: '45%',
            backgroundColor: selected ? colors.accent : colors.backgroundDeep,
            opacity: pressed ? 0.75 : 1,
          },
        ]}
      >
        <Text style={[s.action, { color: selected ? control.edge : colors.text }]}>
          {selected ? '✓ ' : ''}
          {label}
        </Text>
      </Pressable>
    );
  }
  return (
    <Page title="New Game" back={back}>
      <View style={s.options}>
        {option(modes.local[0], !computer, () => setComputer(false))}
        {option(modes.computer[0], computer, () => setComputer(true))}
      </View>
      <View style={s.card}>
        <Text style={s.heading}>{modes[mode][0]}</Text>
        <Text style={s.body}>
          {computer
            ? 'Ivory moves first. Random assigns your colour when the game starts.'
            : modes.local[1]}
        </Text>
        {computer && (
          <>
            <Text style={s.link}>Your colour</Text>
            <View style={s.options}>
              {['Ivory', 'Ebony', 'Random'].map((c) => option(c, colour === c, () => setColour(c)))}
            </View>
            <Text style={s.link}>Difficulty</Text>
            <View style={s.options}>
              {levels.map((level) =>
                option(level, difficulty === level, () => setDifficulty(level)),
              )}
            </View>
          </>
        )}
        <NameFields computer={computer} names={names} change={setNames} prefix="Player" />
        <Action label="Start Game" primary run={() => (replace ? setConfirm(true) : begin())} />
      </View>
      {(['online'] as const).map((mode) => (
        <View
          key={mode}
          accessible
          accessibilityState={{ disabled: true }}
          accessibilityLabel={modes[mode][0] + ', Coming Soon. ' + modes[mode][1]}
          style={s.later}
        >
          <Text style={s.heading}>{modes[mode][0]}</Text>
          <Text style={s.link}>Coming Soon</Text>
          <Text style={s.body}>{modes[mode][1]}</Text>
        </View>
      ))}
      <ConfirmDialog
        testID="replace"
        visible={confirm}
        title="Replace saved match?"
        message="Starting a new game will replace your unfinished match and its undo history."
        confirmLabel="Start New Game"
        onCancel={() => setConfirm(false)}
        onConfirm={() => {
          setConfirm(false);
          begin();
        }}
      />
    </Page>
  );
}
function NameEditor({
  title,
  initial,
  save,
  computer = false,
  computerSide = 'ebony',
}: {
  computer?: boolean;
  computerSide?: keyof Names | undefined;
  title: string;
  initial: Names;
  save: (n: Names) => void;
}) {
  const [draft, setDraft] = useState(initial);
  const [done, setDone] = useState(false);
  return (
    <View style={s.card}>
      <Text style={s.heading}>{title}</Text>
      <NameFields
        names={draft}
        change={(value) => {
          setDone(false);
          setDraft(value);
        }}
        prefix={title}
        computerSide={computerSide}
        computer={computer}
      />
      <Action
        label={'Apply ' + title.toLowerCase()}
        run={() => {
          const next = cleanNames(draft);
          setDraft(next);
          save(next);
          setDone(true);
        }}
      />
      {done && <Text style={s.body}>Names applied</Text>}
    </View>
  );
}
interface Props {
  computer?: boolean;
  computerSide?: keyof Names | undefined;
  settings: Settings;
  current: Names | null;
  version: string;
  error: string;
  configure: (s: Settings) => void;
  rename: (n: Names) => void;
  rules: () => void;
  back: () => void;
}
export function SettingsScreen({
  computer = false,
  computerSide = 'ebony',
  settings,
  current,
  version,
  error,
  configure,
  rename,
  rules,
  back,
}: Props) {
  const [confirm, setConfirm] = useState(false);
  const [reset, setReset] = useState(0);
  return (
    <Page title="Settings" back={back}>
      {error ? (
        <Text accessibilityRole="alert" style={s.body}>
          {error}
        </Text>
      ) : null}
      <View style={[s.card, s.row]}>
        <Text style={s.heading}>Sound effects</Text>
        <Switch
          accessibilityLabel="Sound effects"
          value={settings.sound}
          onValueChange={(sound) => configure({ ...settings, sound })}
        />
      </View>
      {(
        [
          ['haptics', 'Haptic feedback (Android)'],
          ['animations', 'Move animations'],
          ['hints', 'Hints'],
          ['reducedMotion', 'Reduced motion'],
        ] as const
      ).map(([key, label]) => (
        <View key={key} style={[s.card, s.row]}>
          <Text style={[s.heading, { flex: 1 }]}>{label}</Text>
          <Switch
            accessibilityLabel={label}
            value={settings[key]}
            onValueChange={(value) => configure({ ...settings, [key]: value })}
          />
        </View>
      ))}
      <NameEditor
        key={reset}
        title="Future game names"
        initial={settings.names}
        save={(names) => configure({ ...settings, names })}
      />
      {current && (
        <NameEditor
          computerSide={computerSide}
          computer={computer}
          title="Current match names"
          initial={current}
          save={rename}
        />
      )}
      <Action label="Reset to Defaults" run={() => setConfirm(true)} />
      <ConfirmDialog
        visible={confirm}
        title="Reset settings?"
        message="Sound, animations and hints will be on. Haptics and extra motion reduction will be off. Future names will return to Ivory and Ebony. Your saved match stays unchanged."
        testID="reset"
        confirmLabel="Reset"
        onConfirm={() => {
          configure(defaults);
          setReset((v) => v + 1);
          setConfirm(false);
        }}
        onCancel={() => setConfirm(false)}
      />
      <View style={s.card}>
        <Text style={s.heading}>Sri Lanka Checkers</Text>
        <Text style={s.body}>
          Version {version} · Rules {RULE_SET_VERSION}
        </Text>
        <Text style={s.body}>
          A modern family variant inspired by traditional Sri Lankan Dām. Offline multiplayer on one
          device.
        </Text>
        <Action label="How to Play" run={rules} />
      </View>
    </Page>
  );
}
export const s = StyleSheet.create({
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  page: { width: '100%', maxWidth: 520, alignSelf: 'center', padding: spacing.md, gap: spacing.md },
  back: {
    minHeight: layout.minTouchTarget,
    justifyContent: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm,
  },
  title: { fontFamily: fonts.display, fontSize: typography.title, color: colors.text },
  card: {
    backgroundColor: wood.walnut,
    borderColor: colors.accent,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.sm,
  },
  later: {
    backgroundColor: colors.backgroundDeep,
    padding: spacing.md,
    gap: spacing.xs,
    borderRadius: radius.md,
  },
  heading: { fontSize: typography.heading, color: colors.text, fontWeight: '600', flexShrink: 1 },
  body: { color: colors.textMuted, fontSize: typography.body },
  link: { color: colors.accent, fontWeight: '700', fontSize: typography.body },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  button: {
    minHeight: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
    padding: spacing.sm,
  },
  action: {
    color: control.edge,
    fontWeight: '700',
    fontSize: typography.body,
    textAlign: 'center',
  },
  input: {
    backgroundColor: colors.text,
    color: control.edge,
    borderRadius: radius.sm,
    padding: spacing.sm,
    minHeight: layout.minTouchTarget,
    marginTop: spacing.xs,
    fontSize: typography.body,
  },
});
