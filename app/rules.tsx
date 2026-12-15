import { useNavigationGuard } from '@ui/useNavigationGuard';
import { useRouter } from 'expo-router';

import { RulesScreen } from '@ui/screens/RulesScreen';

/** Rules route: presented over the live match, which stays untouched. */
export default function RulesRoute() {
  const router = useRouter();

  const once = useNavigationGuard();
  return <RulesScreen onBack={once(() => router.back())} />;
}
