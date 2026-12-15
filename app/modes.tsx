import { useRouter } from 'expo-router';
import { library, useLibrary } from '@state/library';
import { unfinished } from '@state/persistence';
import { ModesScreen } from '@ui/screens/Preferences';
import { useNavigationGuard } from '@ui/useNavigationGuard';
export default function Modes() {
  const { match, settings, gameError } = useLibrary();
  const router = useRouter(),
    once = useNavigationGuard();
  return (
    <ModesScreen
      initial={settings.names}
      replace={unfinished(match) || !!gameError}
      back={once(() => router.back())}
      start={(names, difficulty, computerSide) =>
        once(() => {
          library.start(names, difficulty, computerSide);
          router.replace('/game');
        })()
      }
    />
  );
}
