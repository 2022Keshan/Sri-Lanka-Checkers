import { useSyncExternalStore } from 'react';
import type { GameSession } from '@state/gameSession';

export const cues = [
  'select',
  'move',
  'capture',
  'jump',
  'promotion',
  'victory',
  'draw',
  'button',
  'illegal',
] as const;
export type Cue = (typeof cues)[number];
type Voice = Pick<import('expo-audio').AudioPlayer, 'pause' | 'play' | 'seekTo' | 'remove'>;

export function createSounds() {
  const voices = new Map<Cue, Voice>();
  const listeners = new Set<() => void>();
  let enabled = true;
  let current: Voice | undefined;
  let revision = 0;
  const timers = new Set<ReturnType<typeof setTimeout>>();
  function stop() {
    revision++;
    for (const timer of timers) clearTimeout(timer);
    timers.clear();
    try {
      current?.pause();
    } catch {
      /* Native audio may already be gone. */
    }
    current = undefined;
  }
  function preload(create: (cue: Cue) => Voice) {
    for (const cue of cues) {
      try {
        voices.set(cue, create(cue));
      } catch {
        /* One unavailable clip should not silence the others. */
      }
    }
    return () => {
      stop();
      for (const voice of voices.values()) {
        try {
          voice.remove();
        } catch {
          /* Best effort during teardown. */
        }
      }
      voices.clear();
    };
  }
  async function start(cue: Cue, token: number) {
    const voice = voices.get(cue);
    if (!voice || token !== revision || !enabled) return;
    try {
      current?.pause();
      current = voice;
      await voice.seekTo(0);
      if (token === revision && current === voice && enabled) voice.play();
    } catch {
      /* Gameplay never depends on the sound device. */
    }
  }
  function play(...sequence: Cue[]) {
    if (!enabled || !sequence.length) return;
    stop();
    const token = revision;
    let delay = 0;
    for (const cue of sequence) {
      if (delay === 0) void start(cue, token);
      else {
        const timer = setTimeout(() => {
          timers.delete(timer);
          void start(cue, token);
        }, delay);
        timers.add(timer);
      }
      delay += cue === 'promotion' ? 375 : 160;
    }
  }
  function toggle() {
    enabled = !enabled;
    if (!enabled) stop();
    else play('button');
    listeners.forEach((fn) => fn());
  }
  function subscribe(fn: () => void) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  }
  return { play, preload, toggle, subscribe, isEnabled: () => enabled };
}
export const sounds = createSounds();
export function useSoundEnabled() {
  return useSyncExternalStore(sounds.subscribe, sounds.isEnabled, sounds.isEnabled);
}
export function withClick(action?: () => void) {
  return (
    action &&
    (() => {
      sounds.play('button');
      action();
    })
  );
}

// Called only for the result of a tap. Undo, restart and renders never enter here.
export function tapCues(before: GameSession, after: GameSession): Cue[] {
  if (before === after) return [];
  if (after.feedback?.kind === 'error') return ['illegal'];
  if (after.pendingPath.length > before.pendingPath.length) return ['jump'];
  const state = after.engineState;
  if (state.ply > before.engineState.ply) {
    const mover = before.engineState.turn;
    const capture = state.captured[mover] > before.engineState.captured[mover];
    const result: Cue[] = [before.pendingPath.length ? 'jump' : capture ? 'capture' : 'move'];
    if (after.feedback?.kind === 'success') result.push('promotion');
    if (state.status.kind === 'win') result.push('victory');
    if (state.status.kind === 'draw') result.push('draw');
    return result;
  }
  return after.selected !== null && before.selected !== after.selected ? ['select'] : [];
}
