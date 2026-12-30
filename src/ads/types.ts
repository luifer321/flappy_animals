export type AdEventName = 'loaded' | 'error' | 'opened' | 'closed';

export type InterstitialHandle = {
  readonly loaded: boolean;
  load(): void;
  show(): Promise<void>;
  destroy(): void;
  addAdEventListener(event: AdEventName, listener: () => void): () => void;
};

export type AdsAdapter = {
  setRequestConfiguration(): Promise<void>;
  initialize(): Promise<void>;
  createInterstitial(adUnitId: string): InterstitialHandle;
};

export type ConsentAdapter = {
  prepare(): Promise<boolean>;
};

export type AdMobService = {
  initialize(): Promise<void>;
  recordCompletedGame(): Promise<void>;
  /**
   * `beforeShow` runs only when an ad is about to appear. Resolve false to skip it.
   */
  maybeShowInterstitial(beforeShow?: () => Promise<boolean>): Promise<'shown' | 'skipped'>;
  destroy(): void;
};
