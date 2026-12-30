import { Platform } from 'react-native';
import { requestTrackingPermissionsAsync } from 'expo-tracking-transparency';
import {
  AdsConsent,
  AdsConsentDebugGeography,
  type AdsConsentInfoOptions,
} from 'react-native-google-mobile-ads';

import type { ConsentAdapter } from './types';

function consentOptions(): AdsConsentInfoOptions | undefined {
  if (!__DEV__) return undefined;
  const debug = process.env.EXPO_PUBLIC_ADMOB_CONSENT_DEBUG;
  if (debug === 'EEA') return { debugGeography: AdsConsentDebugGeography.EEA };
  if (debug === 'US') return { debugGeography: AdsConsentDebugGeography.REGULATED_US_STATE };
  if (debug === 'OTHER') return { debugGeography: AdsConsentDebugGeography.OTHER };
  return undefined;
}

async function readCanRequestAds(): Promise<boolean> {
  const info = await AdsConsent.getConsentInfo();
  return info.canRequestAds;
}

/**
 * Gather UMP consent on every launch, then request ATT on iOS.
 * ATT denial does not block ads; it only limits personalized inventory.
 */
export async function prepareAdsConsent(): Promise<boolean> {
  let canRequestAds = false;
  try {
    const info = await AdsConsent.gatherConsent(consentOptions());
    canRequestAds = info.canRequestAds;
  } catch {
    try {
      canRequestAds = await readCanRequestAds();
    } catch {
      canRequestAds = false;
    }
  }

  if (Platform.OS === 'ios') {
    try {
      await requestTrackingPermissionsAsync();
    } catch {
      // Tracking permission is optional for serving ads.
    }
  }

  return canRequestAds;
}

export const nativeConsentAdapter: ConsentAdapter = {
  prepare: prepareAdsConsent,
};
