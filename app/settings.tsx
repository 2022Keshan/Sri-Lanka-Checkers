import { useRouter } from 'expo-router';
import { library, useLibrary } from '@state/library';
import { unfinished } from '@state/persistence';
import { SettingsScreen } from '@ui/screens/Preferences';
import { useNavigationGuard } from '@ui/useNavigationGuard';
import config from '../app.json';
export default function SettingsRoute() {
  const { settings, match, gameError, settingsError } = useLibrary();
  const router = useRouter(),
    once = useNavigationGuard();
  return (
    <SettingsScreen
      version={config.expo.version}
      error={[settingsError, gameError].filter(Boolean).join(' ')}
      computerSide={match?.computerSide}
      computer={match?.mode === 'computer'}
      current={match && unfinished(match) ? match.names : null}
      settings={settings}
      configure={library.configure}
      rename={library.rename}
      rules={once(() => router.push('/rules'))}
      back={once(() => {
        void library.flush();
        router.back();
      })}
    />
  );
}
