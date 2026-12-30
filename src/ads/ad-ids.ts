import { Platform } from 'react-native';

/**
 * General-audience default. Flip this in one place if the store rating later
 * requires child-directed treatment.
 */
export const TAG_FOR_CHILD_DIRECTED_TREATMENT = false;

/** Google sample interstitial units. Same values as `TestIds.INTERSTITIAL`. */
const TEST_INTERSTITIAL_IDS = {
  ios: 'ca-app-pub-3940256099942544/4411468910',
  android: 'ca-app-pub-3940256099942544/1033173712',
} as const;

export function shouldUseProductionAdUnits(): boolean {
  return !__DEV__ && process.env.EXPO_PUBLIC_ADMOB_USE_PRODUCTION_IDS === '1';
}

export function interstitialAdUnitId(): string | null {
  if (!shouldUseProductionAdUnits()) {
    return Platform.OS === 'ios' ? TEST_INTERSTITIAL_IDS.ios : TEST_INTERSTITIAL_IDS.android;
  }

  const unitId =
    Platform.OS === 'ios'
      ? process.env.EXPO_PUBLIC_ADMOB_IOS_INTERSTITIAL_ID
      : process.env.EXPO_PUBLIC_ADMOB_ANDROID_INTERSTITIAL_ID;

  return unitId && unitId.length > 0 ? unitId : null;
}
