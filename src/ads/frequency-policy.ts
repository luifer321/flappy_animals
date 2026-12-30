/** No interstitial during the first two completed games. */
export const AD_GRACE_GAMES = 2;

/** After the grace period, offer an interstitial on every second completed game. */
export const AD_GAME_INTERVAL = 2;

/** Minimum time between successful interstitial displays. */
export const AD_COOLDOWN_MS = 120_000;

export type FrequencyInput = {
  completedGames: number;
  lastAdShownAtMs: number | null;
  nowMs: number;
  adsEnabled: boolean;
};

/**
 * Whether a Game Over restart may present an interstitial.
 * Availability of a loaded ad is checked separately by the ads service.
 */
export function isInterstitialEligible({
  completedGames,
  lastAdShownAtMs,
  nowMs,
  adsEnabled,
}: FrequencyInput): boolean {
  if (!adsEnabled) return false;
  if (completedGames <= AD_GRACE_GAMES) return false;
  if (completedGames % AD_GAME_INTERVAL !== 0) return false;
  if (lastAdShownAtMs !== null && nowMs - lastAdShownAtMs < AD_COOLDOWN_MS) return false;
  return true;
}
