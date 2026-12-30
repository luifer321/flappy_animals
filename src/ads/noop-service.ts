import type { AdMobService } from './types';

export function createNoopAdMobService(): AdMobService {
  return {
    async initialize() {},
    async recordCompletedGame() {},
    async maybeShowInterstitial() {
      return 'skipped';
    },
    destroy() {},
  };
}
