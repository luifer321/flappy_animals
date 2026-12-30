import { Platform, TurboModuleRegistry } from 'react-native';

import { interstitialAdUnitId } from './ad-ids';
import { createAdMobService } from './admob-service';
import { areInterstitialsEnabled } from './entitlements';
import { createNoopAdMobService } from './noop-service';
import type { AdMobService } from './types';

export type { AdMobService } from './types';
export { areInterstitialsEnabled, setInterstitialsEnabled } from './entitlements';
export { isInterstitialEligible } from './frequency-policy';

let service: AdMobService | null = null;

function nativeAdsAvailable(): boolean {
  return TurboModuleRegistry.get('RNGoogleMobileAdsModule') != null;
}

export function getAdMobService(): AdMobService {
  if (service) return service;

  if (Platform.OS === 'web' || !nativeAdsAvailable()) {
    service = createNoopAdMobService();
    return service;
  }

  /* Native modules are loaded only after the turbo module is present. */
  /* eslint-disable @typescript-eslint/no-require-imports */
  const { createAsyncAdStorage } = require('./async-ad-storage') as typeof import('./async-ad-storage');
  const { nativeConsentAdapter } = require('./consent') as typeof import('./consent');
  const { nativeAdsAdapter } = require('./native-adapter') as typeof import('./native-adapter');
  /* eslint-enable @typescript-eslint/no-require-imports */

  service = createAdMobService({
    storage: createAsyncAdStorage(),
    ads: nativeAdsAdapter,
    consent: nativeConsentAdapter,
    areInterstitialsEnabled,
    getAdUnitId: interstitialAdUnitId,
  });
  return service;
}
