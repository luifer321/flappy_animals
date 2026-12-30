import { isInterstitialEligible } from './frequency-policy';
import type { AdStorage } from './ad-storage';
import type { AdsAdapter, AdMobService, ConsentAdapter, InterstitialHandle } from './types';

const INITIAL_RETRY_MS = 2_000;
const MAX_RETRY_MS = 30_000;

export type AdMobServiceDeps = {
  storage: AdStorage;
  ads: AdsAdapter;
  consent: ConsentAdapter;
  areInterstitialsEnabled: () => boolean;
  getAdUnitId: () => string | null;
  now?: () => number;
};

export function createAdMobService(deps: AdMobServiceDeps): AdMobService {
  const now = deps.now ?? Date.now;

  let initialized = false;
  let initializing: Promise<void> | null = null;
  let destroyed = false;
  let canRequestAds = false;
  let interstitial: InterstitialHandle | null = null;
  let unsubscribers: (() => void)[] = [];
  let loaded = false;
  let loading = false;
  let showing = false;
  let showWaiter: ((result: 'shown' | 'skipped') => void) | null = null;
  let retryMs = INITIAL_RETRY_MS;
  let retryTimer: ReturnType<typeof setTimeout> | null = null;
  let showTimer: ReturnType<typeof setTimeout> | null = null;
  let persistChain: Promise<void> = Promise.resolve();
  let completedGames = 0;
  let lastAdShownAtMs: number | null = null;
  let storageLoaded = false;

  function clearRetry() {
    if (retryTimer !== null) {
      clearTimeout(retryTimer);
      retryTimer = null;
    }
  }

  function clearShowTimer() {
    if (showTimer !== null) {
      clearTimeout(showTimer);
      showTimer = null;
    }
  }

  function finishShow(result: 'shown' | 'skipped') {
    clearShowTimer();
    showing = false;
    const waiter = showWaiter;
    showWaiter = null;
    waiter?.(result);
  }

  function detachListeners() {
    for (const unsubscribe of unsubscribers) unsubscribe();
    unsubscribers = [];
  }

  function destroyInterstitial() {
    detachListeners();
    if (interstitial) {
      interstitial.destroy();
      interstitial = null;
    }
    loaded = false;
    loading = false;
  }

  async function ensureStorage() {
    if (storageLoaded) return;
    const state = await deps.storage.load();
    completedGames = state.completedGames;
    lastAdShownAtMs = state.lastAdShownAtMs;
    storageLoaded = true;
  }

  function persist() {
    persistChain = persistChain
      .then(() =>
        deps.storage.save({
          completedGames,
          lastAdShownAtMs,
        })
      )
      .catch(() => {
        // Persistence failures must not block play.
      });
    return persistChain;
  }

  function scheduleReload() {
    if (destroyed || !initialized || !canRequestAds || showing) return;
    clearRetry();
    retryTimer = setTimeout(() => {
      retryTimer = null;
      preload();
    }, retryMs);
    retryMs = Math.min(retryMs * 2, MAX_RETRY_MS);
  }

  function attachListeners(ad: InterstitialHandle) {
    unsubscribers = [
      ad.addAdEventListener('loaded', () => {
        loaded = true;
        loading = false;
        retryMs = INITIAL_RETRY_MS;
      }),
      ad.addAdEventListener('error', () => {
        loaded = false;
        loading = false;
        if (showing) finishShow('skipped');
        scheduleReload();
      }),
      ad.addAdEventListener('opened', () => {
        lastAdShownAtMs = now();
        void persist();
      }),
      ad.addAdEventListener('closed', () => {
        loaded = false;
        finishShow('shown');
        preload();
      }),
    ];
  }

  function ensureInterstitial(): InterstitialHandle | null {
    if (interstitial) return interstitial;
    const adUnitId = deps.getAdUnitId();
    if (!adUnitId) return null;
    interstitial = deps.ads.createInterstitial(adUnitId);
    attachListeners(interstitial);
    return interstitial;
  }

  function preload() {
    if (destroyed || !initialized || !canRequestAds || showing || loading || loaded) return;
    const ad = ensureInterstitial();
    if (!ad) return;
    loading = true;
    try {
      ad.load();
    } catch {
      loading = false;
      scheduleReload();
    }
  }

  async function initialize() {
    if (destroyed) return;
    if (initialized) return;
    if (initializing) return initializing;

    initializing = (async () => {
      await ensureStorage();
      try {
        canRequestAds = await deps.consent.prepare();
      } catch {
        canRequestAds = false;
      }
      if (!canRequestAds || destroyed) {
        initialized = true;
        return;
      }
      try {
        await deps.ads.setRequestConfiguration();
        await deps.ads.initialize();
        initialized = true;
        preload();
      } catch {
        initialized = true;
        canRequestAds = false;
      }
    })();

    try {
      await initializing;
    } finally {
      initializing = null;
    }
  }

  async function recordCompletedGame() {
    await ensureStorage();
    completedGames += 1;
    await persist();
    if (initialized && canRequestAds) preload();
  }

  async function maybeShowInterstitial(
    beforeShow?: () => Promise<boolean>
  ): Promise<'shown' | 'skipped'> {
    if (destroyed) return 'skipped';
    if (showing) {
      return new Promise((resolve) => {
        const previous = showWaiter;
        showWaiter = (result) => {
          previous?.(result);
          resolve(result);
        };
      });
    }

    // A slow start must not hold the restart, so this game goes without an ad.
    if (!initialized) {
      void initialize();
      return 'skipped';
    }

    await persistChain;
    await ensureStorage();

    if (
      !isInterstitialEligible({
        completedGames,
        lastAdShownAtMs,
        nowMs: now(),
        adsEnabled: deps.areInterstitialsEnabled(),
      })
    ) {
      return 'skipped';
    }

    const ad = interstitial;
    if (!ad || !loaded || !ad.loaded) {
      preload();
      return 'skipped';
    }

    showing = true;
    if (beforeShow) {
      const proceed = await beforeShow().catch(() => false);
      if (!proceed || destroyed || !loaded || !ad.loaded) {
        finishShow('skipped');
        preload();
        return 'skipped';
      }
    }

    loaded = false;
    const closed = new Promise<'shown' | 'skipped'>((resolve) => {
      const previous = showWaiter;
      showWaiter = (result) => {
        previous?.(result);
        resolve(result);
      };
    });

    try {
      await ad.show();
    } catch {
      finishShow('skipped');
      preload();
      return 'skipped';
    }

    if (showing) {
      showTimer = setTimeout(() => {
        showTimer = null;
        if (!showing) return;
        finishShow('skipped');
        preload();
      }, 60_000);
    }

    return closed;
  }

  function destroy() {
    destroyed = true;
    clearRetry();
    finishShow('skipped');
    destroyInterstitial();
  }

  return {
    initialize,
    recordCompletedGame,
    maybeShowInterstitial,
    destroy,
  };
}
