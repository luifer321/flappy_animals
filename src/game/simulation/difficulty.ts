/**
 * Decides where each gap goes. The next gap is chosen inside the band the
 * player can still reach, so a sequence cannot be unfair, and the choice does
 * not follow the previous height, so the course does not wander like a wave.
 */
import { BIRD, DIFFICULTY, OBSTACLES, STAGES, WORLD } from '../config';
import { nextRandom } from './random';
import type { World } from './types';

/** If less than this share of a side's reach remains, the other side is used. */
const SHORT_SIDE = 0.35;
/** How often a small jump is kept, so a large jump is never certain. */
const SMALL_CHANCE = 0.2;

export function stageIndexFor(column: number): number {
  'worklet';
  let index = 0;
  while (index + 1 < STAGES.length && column >= STAGES[index + 1].firstColumn) index++;
  return index;
}

function smallestMove(column: number, stageIndex: number): number {
  'worklet';
  const share = STAGES[stageIndex].minMove;
  const from = STAGES[STAGES.length - 1].firstColumn;
  if (column <= from) return share;
  const progress = Math.min(1, (column - from) / (DIFFICULTY.peakColumn - from));
  return share + (DIFFICULTY.peakMinMove - share) * progress;
}

/** Puts the course back to where a run starts. */
export function resetCourse(world: World): void {
  'worklet';
  world.nextColumn = world.startColumn;
  world.speed = STAGES[stageIndexFor(world.startColumn)].speed;
  world.gapCentre = BIRD.startY;
}

/** The centre of the gap for column `world.nextColumn`. */
export function nextGapCentre(world: World): number {
  'worklet';
  const column = world.nextColumn;
  const stageIndex = stageIndexFor(column);
  const stage = STAGES[stageIndex];
  const highest = OBSTACLES.minColumn + stage.gapHeight / 2;
  const lowest = WORLD.groundY - OBSTACLES.minColumn - stage.gapHeight / 2;
  const previous = world.gapCentre;
  // The first column of a stage moves only a little.
  const gentle = column === stage.firstColumn ? 0.3 : 1;
  const climb = stage.maxClimb * gentle;
  const drop = stage.maxDrop * gentle;

  let low = Math.max(highest, previous - climb);
  let high = Math.min(lowest, previous + drop);
  const climbRoom = previous - low;
  const dropRoom = high - previous;
  if (climbRoom < SHORT_SIDE * climb && dropRoom > 0) low = previous;
  else if (dropRoom < SHORT_SIDE * drop && climbRoom > 0) high = previous;

  const least = smallestMove(column, stageIndex) * Math.min(climb, drop);
  let centre = low + nextRandom(world) * (high - low);
  // One redraw is enough to make small jumps uncommon without forcing a side.
  if (Math.abs(centre - previous) < least && nextRandom(world) > SMALL_CHANCE) {
    centre = low + nextRandom(world) * (high - low);
  }
  return Math.max(highest, Math.min(lowest, centre));
}
