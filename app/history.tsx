import { useRouter } from 'expo-router';
import { library, useLibrary } from '@state/library';
import { History } from '@ui/screens/History';
export default function HistoryRoute() {
  const router = useRouter();
  const { history, historyError, settings } = useLibrary();
  return (
    <History
      rows={history}
      error={historyError}
      settings={settings}
      back={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      remove={library.remove}
      clear={library.clear}
    />
  );
}
