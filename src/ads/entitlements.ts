/**
 * Future No Ads / premium purchases flip this without changing the game engine.
 * Interstitials stay enabled until that entitlement exists.
 */
let interstitialsEnabled = true;

export function areInterstitialsEnabled(): boolean {
  return interstitialsEnabled;
}

export function setInterstitialsEnabled(enabled: boolean): void {
  interstitialsEnabled = enabled;
}
