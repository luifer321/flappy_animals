import type { GameEvent, Phase } from './simulation/types';

export type HudState = { phase: Phase; score: number };

/**
 * What React is allowed to know about a run. It only changes on game events, so
 * nothing re-renders from frame to frame.
 */
export function createGameStore() {
  let state: HudState = { phase: 'ready', score: 0 };
  const listeners = new Set<() => void>();

  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getSnapshot: () => state,
    dispatch(event: GameEvent) {
      if (event.type === 'phase') state = { ...state, phase: event.phase };
      else if (event.type === 'score') state = { ...state, score: event.score };
      listeners.forEach((listener) => listener());
    },
  };
}

export type GameStore = ReturnType<typeof createGameStore>;
