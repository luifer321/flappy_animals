import type { Action, Phase } from './types';

/** The only place that decides which state changes are allowed. */
export function transition(phase: Phase, action: Action): Phase | null {
  'worklet';
  if (action === 'flap' && (phase === 'ready' || phase === 'paused')) return 'playing';
  if (action === 'pause' && phase === 'playing') return 'paused';
  if (action === 'crash' && phase === 'playing') return 'dying';
  if (action === 'land' && phase === 'dying') return 'gameOver';
  if (action === 'restart' && phase === 'gameOver') return 'ready';
  return null;
}
