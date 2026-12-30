import { createMemoryAdStorage } from '../ad-storage';
import { createAdMobService } from '../admob-service';
import type { AdEventName, AdsAdapter, InterstitialHandle } from '../types';

type FakeAd = Omit<InterstitialHandle, 'loaded'> & {
  loaded: boolean;
  listeners: Map<AdEventName, Set<() => void>>;
  emit(event: AdEventName): void;
  loadCalls: number;
  showCalls: number;
  destroyed: boolean;
};

function createFakeAd(options?: { showRejects?: boolean }): FakeAd {
  const listeners = new Map<AdEventName, Set<() => void>>();
  const ad: FakeAd = {
    listeners,
    loadCalls: 0,
    showCalls: 0,
    destroyed: false,
    loaded: false,
    load() {
      ad.loadCalls += 1;
    },
    async show() {
      ad.showCalls += 1;
      if (options?.showRejects) throw new Error('show failed');
    },
    destroy() {
      ad.destroyed = true;
    },
    addAdEventListener(event, listener) {
      const set = listeners.get(event) ?? new Set();
      set.add(listener);
      listeners.set(event, set);
      return () => {
        set.delete(listener);
      };
    },
    emit(event) {
      if (event === 'loaded') ad.loaded = true;
      if (event === 'closed' || event === 'error') ad.loaded = false;
      listeners.get(event)?.forEach((listener) => listener());
    },
  };
  return ad;
}

function createHarness(options?: {
  completedGames?: number;
  lastAdShownAtMs?: number | null;
  adsEnabled?: boolean;
  canRequestAds?: boolean;
  showRejects?: boolean;
  nowMs?: number;
}) {
  const ad = createFakeAd({ showRejects: options?.showRejects });
  let created = 0;
  const ads: AdsAdapter = {
    async setRequestConfiguration() {},
    async initialize() {},
    createInterstitial() {
      created += 1;
      return ad;
    },
  };
  const storage = createMemoryAdStorage({
    completedGames: options?.completedGames ?? 0,
    lastAdShownAtMs: options?.lastAdShownAtMs ?? null,
  });
  let nowMs = options?.nowMs ?? 1_000_000;
  const service = createAdMobService({
    storage,
    ads,
    consent: {
      async prepare() {
        return options?.canRequestAds ?? true;
      },
    },
    areInterstitialsEnabled: () => options?.adsEnabled ?? true,
    getAdUnitId: () => 'test-interstitial',
    now: () => nowMs,
  });
  return {
    ad,
    service,
    storage,
    created: () => created,
    setNow(next: number) {
      nowMs = next;
    },
  };
}

async function waitFor(predicate: () => boolean) {
  for (let i = 0; i < 20; i++) {
    if (predicate()) return;
    await Promise.resolve();
  }
  throw new Error('Timed out waiting for ad service');
}

async function loadAd(harness: ReturnType<typeof createHarness>) {
  await harness.service.initialize();
  harness.ad.emit('loaded');
}

test('initializes once, preloads, and reuses a single interstitial instance', async () => {
  const harness = createHarness();
  await harness.service.initialize();
  await harness.service.initialize();
  expect(harness.created()).toBe(1);
  expect(harness.ad.loadCalls).toBe(1);
});

test('records completed games and persists the count', async () => {
  const harness = createHarness();
  await harness.service.recordCompletedGame();
  await harness.service.recordCompletedGame();
  expect(await harness.storage.load()).toEqual({
    completedGames: 2,
    lastAdShownAtMs: null,
  });
});

test('shows a loaded interstitial after an eligible game and records the display time', async () => {
  const harness = createHarness({ completedGames: 4 });
  await loadAd(harness);

  const shown = harness.service.maybeShowInterstitial();
  await waitFor(() => harness.ad.showCalls === 1);
  expect(harness.ad.showCalls).toBe(1);

  harness.ad.emit('opened');
  harness.ad.emit('closed');
  await expect(shown).resolves.toBe('shown');
  expect(await harness.storage.load()).toEqual({
    completedGames: 4,
    lastAdShownAtMs: 1_000_000,
  });
});

test('skips the ad and lets restart continue when the interstitial is not loaded', async () => {
  const harness = createHarness({ completedGames: 4 });
  await harness.service.initialize();
  await expect(harness.service.maybeShowInterstitial()).resolves.toBe('skipped');
  expect(harness.ad.showCalls).toBe(0);
});

test('skips the ad when show fails so restart is never blocked', async () => {
  const harness = createHarness({ completedGames: 4, showRejects: true });
  await loadAd(harness);
  await expect(harness.service.maybeShowInterstitial()).resolves.toBe('skipped');
});

test('does not present a second interstitial while one is already showing', async () => {
  const harness = createHarness({ completedGames: 4 });
  await loadAd(harness);

  const first = harness.service.maybeShowInterstitial();
  await waitFor(() => harness.ad.showCalls === 1);
  const second = harness.service.maybeShowInterstitial();
  expect(harness.ad.showCalls).toBe(1);

  harness.ad.emit('opened');
  harness.ad.emit('closed');
  await expect(first).resolves.toBe('shown');
  await expect(second).resolves.toBe('shown');
  expect(harness.ad.showCalls).toBe(1);
});

test('does not initialize or load ads when consent cannot request them', async () => {
  const harness = createHarness({ canRequestAds: false, completedGames: 4 });
  await harness.service.initialize();
  expect(harness.created()).toBe(0);
  await expect(harness.service.maybeShowInterstitial()).resolves.toBe('skipped');
});

test('runs beforeShow only when an ad is due and loaded', async () => {
  const beforeShow = jest.fn(async () => true);
  const notDue = createHarness({ completedGames: 5 });
  await loadAd(notDue);
  await notDue.service.maybeShowInterstitial(beforeShow);
  const notLoaded = createHarness({ completedGames: 4 });
  await notLoaded.service.initialize();
  await notLoaded.service.maybeShowInterstitial(beforeShow);
  expect(beforeShow).not.toHaveBeenCalled();

  const due = createHarness({ completedGames: 4 });
  await loadAd(due);
  const shown = due.service.maybeShowInterstitial(beforeShow);
  await waitFor(() => due.ad.showCalls === 1);
  expect(beforeShow).toHaveBeenCalledTimes(1);
  due.ad.emit('closed');
  await expect(shown).resolves.toBe('shown');
});

test('keeps the ad for later when beforeShow says not to show it', async () => {
  const harness = createHarness({ completedGames: 4 });
  await loadAd(harness);
  await expect(harness.service.maybeShowInterstitial(async () => false)).resolves.toBe('skipped');
  expect(harness.ad.showCalls).toBe(0);

  const shown = harness.service.maybeShowInterstitial();
  await waitFor(() => harness.ad.showCalls === 1);
  harness.ad.emit('closed');
  await expect(shown).resolves.toBe('shown');
});

test('skips the ad when it fails during the delay', async () => {
  const harness = createHarness({ completedGames: 4 });
  await loadAd(harness);
  const result = harness.service.maybeShowInterstitial(async () => {
    harness.ad.emit('error');
    return true;
  });
  await expect(result).resolves.toBe('skipped');
  expect(harness.ad.showCalls).toBe(0);
  harness.service.destroy();
});

test('never waits for a slow start', async () => {
  const harness = createHarness({ completedGames: 4 });
  await expect(harness.service.maybeShowInterstitial()).resolves.toBe('skipped');
});

test('destroy removes listeners and releases the interstitial', async () => {
  const harness = createHarness();
  await loadAd(harness);
  harness.service.destroy();
  expect(harness.ad.destroyed).toBe(true);
  expect(harness.ad.listeners.get('loaded')?.size ?? 0).toBe(0);
});
