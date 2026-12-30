import {
  AdsConsent,
  AdsConsentDebugGeography,
  type AdsConsentInfoOptions,
} from 'react-native-google-mobile-ads';

import type { ConsentAdapter } from './types';

/**
 * Every player is treated as under the age of consent, so UMP never shows a form.
 * Ad requests carry their own child treatment; see `native-adapter.ts`.
 */
function consentOptions(): AdsConsentInfoOptions {
  const options: AdsConsentInfoOptions = { tagForUnderAgeOfConsent: true };
  if (!__DEV__) return options;
  const debug = process.env.EXPO_PUBLIC_ADMOB_CONSENT_DEBUG;
  if (debug === 'EEA') options.debugGeography = AdsConsentDebugGeography.EEA;
  if (debug === 'US') options.debugGeography = AdsConsentDebugGeography.REGULATED_US_STATE;
  if (debug === 'OTHER') options.debugGeography = AdsConsentDebugGeography.OTHER;
  return options;
}

/** Asks UMP on every launch whether ads may be requested. */
export async function prepareAdsConsent(): Promise<boolean> {
  try {
    return (await AdsConsent.gatherConsent(consentOptions())).canRequestAds;
  } catch {
    try {
      return (await AdsConsent.getConsentInfo()).canRequestAds;
    } catch {
      return false;
    }
  }
}

export const nativeConsentAdapter: ConsentAdapter = {
  prepare: prepareAdsConsent,
};
