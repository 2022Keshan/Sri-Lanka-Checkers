import type { createLibrary } from './persistence';
import type { createSounds } from '../audio/sounds';

export function bindSound(
  library: ReturnType<typeof createLibrary>,
  sounds: ReturnType<typeof createSounds>,
) {
  const sync = () => {
    const s = library.snapshot();
    if (s.ready && s.settings.sound !== sounds.isEnabled()) sounds.toggle();
  };
  const off = library.subscribe(sync);
  const detach = sounds.subscribe(() => {
    const { ready, settings } = library.snapshot();
    if (ready && settings.sound !== sounds.isEnabled())
      library.configure({ ...settings, sound: sounds.isEnabled() });
  });
  sync();
  return () => {
    off();
    detach();
  };
}
