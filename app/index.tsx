import { useRouter } from 'expo-router';
import { useLibrary } from '@state/library';
import { unfinished } from '@state/persistence';
import HomeScreen from '@ui/screens/HomeScreen';
import { useNavigationGuard } from '@ui/useNavigationGuard';
export default function HomeRoute() {
  const router = useRouter(),
    once = useNavigationGuard();
  const { match, gameError, settingsError } = useLibrary();
  return (
    <HomeScreen
      error={[gameError, settingsError].filter(Boolean).join(' ')}
      onContinue={unfinished(match) ? once(() => router.push('/game')) : undefined}
      onNewGame={once(() => router.push('/modes'))}
      onOpenRules={once(() => router.push('/rules'))}
      onSettings={once(() => router.push('/settings'))}
    />
  );
}
