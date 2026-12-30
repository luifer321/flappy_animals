import AsyncStorage from '@react-native-async-storage/async-storage';

import type { AdStorage } from './ad-storage';

const COMPLETED_GAMES_KEY = 'flappy_animals.ads.completedGames';
const LAST_AD_SHOWN_AT_KEY = 'flappy_animals.ads.lastAdShownAtMs';

function parseCount(value: string | null): number {
  if (value === null) return 0;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? Math.floor(parsed) : 0;
}

function parseTimestamp(value: string | null): number | null {
  if (value === null || value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

export function createAsyncAdStorage(
  storage: Pick<typeof AsyncStorage, 'getItem' | 'setItem'> = AsyncStorage
): AdStorage {
  return {
    async load() {
      const [completedGames, lastAdShownAtMs] = await Promise.all([
        storage.getItem(COMPLETED_GAMES_KEY),
        storage.getItem(LAST_AD_SHOWN_AT_KEY),
      ]);
      return {
        completedGames: parseCount(completedGames),
        lastAdShownAtMs: parseTimestamp(lastAdShownAtMs),
      };
    },
    async save(state) {
      await Promise.all([
        storage.setItem(COMPLETED_GAMES_KEY, String(state.completedGames)),
        storage.setItem(
          LAST_AD_SHOWN_AT_KEY,
          state.lastAdShownAtMs === null ? '' : String(state.lastAdShownAtMs)
        ),
      ]);
    },
  };
}
