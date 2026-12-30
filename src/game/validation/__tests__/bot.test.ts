/**
 * @jest-environment node
 */
import { DIFFICULTY, STAGES } from '../../config';
import { proveCourse, type SafeSet } from '../reachability';
import { measure } from './bot';

let sets: SafeSet[];
beforeAll(() => {
  sets = proveCourse(STAGES);
}, 120_000);

test('taps inside the timing window never crash, through every stage change', () => {
  const columns = DIFFICULTY.peakColumn + 20;
  const result = measure(sets, 0, columns, 8, 'window');
  expect(result).toMatchObject({ crashes: 0, missed: 0 });
  expect(result.passed).toBeGreaterThanOrEqual(8 * columns);
}, 300_000);

test.each(STAGES)('taps inside the window never crash from speed $speed', (stage) => {
  const result = measure(sets, stage.firstColumn, 30, 6, 'window');
  expect(result).toMatchObject({ crashes: 0, missed: 0 });
}, 300_000);

test('worse timing crashes more often at each stage, without a sudden jump', () => {
  // Misses the best moment by up to 83 ms.
  const rates = STAGES.map((stage) => {
    // Stage 1 is short, so it takes more runs to cover as many columns.
    const columns = stage.firstColumn === 0 ? STAGES[1].firstColumn : 10;
    return measure(sets, stage.firstColumn, columns, 1000 / columns, 10).crashesPer100;
  });
  // Crashes per 100 columns.
  for (let i = 1; i < rates.length; i++) {
    expect(rates[i] - rates[i - 1]).toBeGreaterThan(-1);
    expect(rates[i] - rates[i - 1]).toBeLessThan(8);
  }
  expect(rates[rates.length - 1]).toBeGreaterThan(rates[0] * 2);
}, 300_000);
