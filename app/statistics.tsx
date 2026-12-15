import { useRouter } from 'expo-router';
import { useLibrary } from '@state/library';
import { Statistics } from '@ui/screens/History';
export default function StatisticsRoute() {
  const router = useRouter();
  const { history, historyError } = useLibrary();
  return (
    <Statistics
      rows={history}
      error={historyError}
      back={() => (router.canGoBack() ? router.back() : router.replace('/'))}
    />
  );
}
