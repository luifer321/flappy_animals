export type AdPersistedState = {
  completedGames: number;
  lastAdShownAtMs: number | null;
};

export type AdStorage = {
  load(): Promise<AdPersistedState>;
  save(state: AdPersistedState): Promise<void>;
};

export function createMemoryAdStorage(initial?: Partial<AdPersistedState>): AdStorage {
  let state: AdPersistedState = {
    completedGames: initial?.completedGames ?? 0,
    lastAdShownAtMs: initial?.lastAdShownAtMs ?? null,
  };
  return {
    async load() {
      return { ...state };
    },
    async save(next) {
      state = { ...next };
    },
  };
}
