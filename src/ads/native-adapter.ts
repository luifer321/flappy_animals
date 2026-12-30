import mobileAds, {
  AdEventType,
  InterstitialAd,
} from 'react-native-google-mobile-ads';

import { TAG_FOR_CHILD_DIRECTED_TREATMENT } from './ad-ids';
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

export const nativeAdsAdapter: AdsAdapter = {
  async setRequestConfiguration() {
    await mobileAds().setRequestConfiguration({
      tagForChildDirectedTreatment: TAG_FOR_CHILD_DIRECTED_TREATMENT,
    });
  },
  async initialize() {
    await mobileAds().initialize();
  },
  createInterstitial(adUnitId: string) {
    return wrapInterstitial(InterstitialAd.createForAdRequest(adUnitId));
  },
};
