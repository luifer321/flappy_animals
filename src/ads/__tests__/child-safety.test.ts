import appConfig from '../../../app.config';

const mockGatherConsent = jest.fn(async () => ({ canRequestAds: true }));
const mockSetRequestConfiguration = jest.fn(async () => {});
const mockCreateForAdRequest = jest.fn(() => ({}));

jest.mock('react-native-google-mobile-ads', () => ({
  __esModule: true,
  default: () => ({ setRequestConfiguration: mockSetRequestConfiguration }),
  AdEventType: {},
  AdsConsent: { gatherConsent: mockGatherConsent },
  AdsConsentDebugGeography: {},
  AgeRestrictedTreatment: { CHILD: 'child' },
  InterstitialAd: { createForAdRequest: mockCreateForAdRequest },
  MaxAdContentRating: { G: 'G' },
}));

test('every ad request gets child treatment and G-rated, non-personalized ads', async () => {
  const { nativeAdsAdapter } = jest.requireActual<typeof import('../native-adapter')>('../native-adapter');
  await nativeAdsAdapter.setRequestConfiguration();
  expect(mockSetRequestConfiguration).toHaveBeenCalledWith({
    ageRestrictedTreatment: 'child',
    maxAdContentRating: 'G',
  });
  nativeAdsAdapter.createInterstitial('unit');
  expect(mockCreateForAdRequest).toHaveBeenCalledWith('unit', {
    requestNonPersonalizedAdsOnly: true,
  });
});

test('consent is requested as under age, so no form is shown', async () => {
  const { prepareAdsConsent } = jest.requireActual<typeof import('../consent')>('../consent');
  await expect(prepareAdsConsent()).resolves.toBe(true);
  expect(mockGatherConsent).toHaveBeenCalledWith(
    expect.objectContaining({ tagForUnderAgeOfConsent: true })
  );
});

test('the advertising ID is blocked and nothing asks to track', () => {
  const config = appConfig({ config: { name: 'x', slug: 'x' } } as Parameters<typeof appConfig>[0]);
  expect(config.android?.blockedPermissions).toContain('com.google.android.gms.permission.AD_ID');
  expect(JSON.stringify(config)).not.toMatch(/tracking/i);
});
