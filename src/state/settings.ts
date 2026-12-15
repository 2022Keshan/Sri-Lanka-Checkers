export type Names = Readonly<{ ivory: string; ebony: string }>;
export type Settings = Readonly<{
  version: 1;
  sound: boolean;
  hints: boolean;
  animations: boolean;
  haptics: boolean;
  reducedMotion: boolean;
  names: Names;
}>;
export const defaults: Settings = {
  version: 1,
  sound: true,
  hints: true,
  animations: true,
  haptics: false,
  reducedMotion: false,
  names: { ivory: 'Ivory', ebony: 'Ebony' },
};
export const nameLimit = 20;
export function cleanNames(names: Names): Names {
  function clean(value: string, fallback: string) {
    return (
      Array.from(value.replace(/\s+/gu, ' ').trim()).slice(0, nameLimit).join('').trim() || fallback
    );
  }
  return { ivory: clean(names.ivory, 'Ivory'), ebony: clean(names.ebony, 'Ebony') };
}
export function validNames(value: unknown): value is Names {
  const n = value as Partial<Names> | null;
  if (typeof n?.ivory !== 'string' || typeof n.ebony !== 'string') return false;
  const normalized = cleanNames(n as Names);
  return n.ivory === normalized.ivory && n.ebony === normalized.ebony;
}
export function parseSettings(raw: string | null): Settings {
  if (!raw) return defaults;
  try {
    const v = JSON.parse(raw);
    if (v?.version === 1 && typeof v.sound === 'boolean' && validNames(v.names))
      return {
        version: 1,
        sound: v.sound,
        names: v.names,
        hints: v.hints !== false,
        animations: v.animations !== false,
        haptics: v.haptics === true,
        reducedMotion: v.reducedMotion === true,
      };
  } catch {
    /* Fall back independently of the match. */
  }
  return defaults;
}
