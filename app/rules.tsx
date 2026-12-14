import { useRouter } from 'expo-router';

import { RulesScreen } from '@ui/screens/RulesScreen';

/** Rules route: presented over the live match, which stays untouched. */
export default function RulesRoute() {
  const router = useRouter();

  return <RulesScreen onBack={() => router.back()} />;
}
