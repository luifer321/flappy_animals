import {
  AD_COOLDOWN_MS,
  isInterstitialEligible,
  type FrequencyInput,
} from '../frequency-policy';

function eligible(overrides: Partial<FrequencyInput> = {}) {
  return isInterstitialEligible({
    completedGames: 4,
    lastAdShownAtMs: null,
    nowMs: 1_000_000,
    adsEnabled: true,
    ...overrides,
  });
}

test('the first two completed games never show an interstitial', () => {
  expect(eligible({ completedGames: 1 })).toBe(false);
  expect(eligible({ completedGames: 2 })).toBe(false);
});

test('after the grace period, only every second completed game is eligible', () => {
  expect(eligible({ completedGames: 3 })).toBe(false);
  expect(eligible({ completedGames: 4 })).toBe(true);
  expect(eligible({ completedGames: 5 })).toBe(false);
  expect(eligible({ completedGames: 6 })).toBe(true);
});

test('ads stay hidden until 120 seconds have passed since the last display', () => {
  const lastAdShownAtMs = 1_000_000;
  expect(
    eligible({
      lastAdShownAtMs,
      nowMs: lastAdShownAtMs + AD_COOLDOWN_MS - 1,
    })
  ).toBe(false);
  expect(
    eligible({
      lastAdShownAtMs,
      nowMs: lastAdShownAtMs + AD_COOLDOWN_MS,
    })
  ).toBe(true);
});

test('a missing last-display timestamp is treated as never shown', () => {
  expect(eligible({ lastAdShownAtMs: null })).toBe(true);
});

test('a No Ads entitlement disables every interstitial', () => {
  expect(eligible({ adsEnabled: false, completedGames: 4 })).toBe(false);
});
