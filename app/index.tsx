import { useRouter } from 'expo-router';

import HomeScreen from '@ui/screens/HomeScreen';

/** Home route: wires navigation into the presentational home screen. */
export default function HomeRoute() {
  const router = useRouter();

  return <HomeScreen onOpenPrototype={() => router.push('/game')} />;
}
