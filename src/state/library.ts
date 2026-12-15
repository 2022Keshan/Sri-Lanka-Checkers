import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { createLibrary } from './persistence';

export const library = createLibrary(AsyncStorage);
export function useLibrary() {
  return useSyncExternalStore(library.subscribe, library.snapshot, library.snapshot);
}
