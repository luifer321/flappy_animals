/**
 * @jest-environment node
 */
import { STAGES } from '../../config';
import { isEmpty, openingIsSafe, proveCourse, safeForever, steadyLeg } from '../reachability';

/** The table may use at most this share of what each stage can be proven to allow. */
const RESERVE = 0.8;

test('every stage, stage change and opening can be survived as played', () => {
  const sets = proveCourse(STAGES);
  expect(sets.findLastIndex(isEmpty)).toBe(-1);
  // A run can start at any stage through the development option.
  for (const stage of STAGES) {
    expect([stage.firstColumn, openingIsSafe(STAGES, stage.firstColumn, sets)]).toEqual([
      stage.firstColumn,
      true,
    ]);
  }
}, 120_000);

test.each(STAGES)('the stage at speed $speed keeps a reserve', (stage) => {
  const set = safeForever(steadyLeg(stage, 1 / RESERVE));
  expect(isEmpty(set)).toBe(false);
}, 120_000);

test('a table that asks too much is rejected', () => {
  const unfair = STAGES.map((stage) => ({ ...stage, speed: stage.speed + 60 }));
  expect(proveCourse(unfair).findLastIndex(isEmpty)).toBeGreaterThanOrEqual(0);
}, 120_000);
