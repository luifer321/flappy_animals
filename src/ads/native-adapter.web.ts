import type { AdsAdapter } from './types';

export const nativeAdsAdapter: AdsAdapter = {
  async setRequestConfiguration() {},
  async initialize() {},
  createInterstitial() {
    throw new Error('AdMob is not available on web');
  },
};
