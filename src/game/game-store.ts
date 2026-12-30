import type { GameEvent, Phase } from './simulation/types';

export type HudState = {
  phase: Phase;
  score: number;
  /** An ad is about to appear or is open, so the restart prompt waits. */
  adBreak: boolean;
};

/**
 * What React is allowed to know about a run. It only changes on game events, so
 * nothing re-renders from frame to frame.
 */
export function createGameStore() {
  let state: HudState = { phase: 'ready', score: 0, adBreak: false };
  const listeners = new Set<() => void>();

  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getSnapshot: () => state,
    setAdBreak(adBreak: boolean) {
      if (state.adBreak === adBreak) return;
      state = { ...state, adBreak };
      listeners.forEach((listener) => listener());
    },
    dispatch(event: GameEvent) {
      if (event.type === 'phase') state = { ...state, phase: event.phase };
      else if (event.type === 'score') state = { ...state, score: event.score };
      listeners.forEach((listener) => listener());
    },
  };
}

export type GameStore = ReturnType<typeof createGameStore>;
