import mobileAds, {
  AdEventType,
  AgeRestrictedTreatment,
  InterstitialAd,
  MaxAdContentRating,
} from 'react-native-google-mobile-ads';

import type { AdEventName, AdsAdapter, InterstitialHandle } from './types';

const EVENT_MAP = {
  loaded: AdEventType.LOADED,
  error: AdEventType.ERROR,
  opened: AdEventType.OPENED,
  closed: AdEventType.CLOSED,
} as const;

function wrapInterstitial(ad: InterstitialAd): InterstitialHandle {
  return {
    get loaded() {
      return ad.loaded;
    },
    load() {
      ad.load();
    },
    show() {
      return ad.show();
    },
    destroy() {
      ad.destroy();
    },
    addAdEventListener(event: AdEventName, listener: () => void) {
      return ad.addAdEventListener(EVENT_MAP[event], listener);
    },
  };
}

/**
 * The game is for all ages and never asks a player's age, so every request gets
 * child treatment: no personalized ads, no advertising ID, and G-rated ads only.
 * Loosening this needs an age screen first. See docs/admob.md.
 */
export const nativeAdsAdapter: AdsAdapter = {
  async setRequestConfiguration() {
    await mobileAds().setRequestConfiguration({
      ageRestrictedTreatment: AgeRestrictedTreatment.CHILD,
      maxAdContentRating: MaxAdContentRating.G,
    });
  },
  async initialize() {
    await mobileAds().initialize();
  },
  createInterstitial(adUnitId: string) {
    return wrapInterstitial(
      InterstitialAd.createForAdRequest(adUnitId, { requestNonPersonalizedAdsOnly: true })
    );
  },
};
