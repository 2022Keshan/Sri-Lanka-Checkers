import { useRouter } from 'expo-router';

import HomeScreen from '@ui/screens/HomeScreen';

/** Home route: a fresh match starts through the engine on the game route. */
export default function HomeRoute() {
  const router = useRouter();

  return <HomeScreen onNewGame={() => router.push('/game')} />;
}
