import { ANIMAL_CHOICES, DEFAULT_ANIMAL, loadAnimal, parseAnimal, saveAnimal } from '../animal-choice';
import atlas from '../rendering/animal-atlas.json';

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: { getItem: jest.fn(), setItem: jest.fn() },
}));

function memoryStorage() {
  const values = new Map<string, string>();
  return {
    getItem: async (key: string) => values.get(key) ?? null,
    setItem: async (key: string, value: string) => {
      values.set(key, value);
    },
  };
}

test('every animal in the atlas can be picked', () => {
  expect(ANIMAL_CHOICES.map(({ name }) => name)).toEqual(atlas.animals.map(({ name }) => name));
});

test('an unknown animal falls back to the starter', () => {
  expect(parseAnimal('fox')).toBe('fox');
  expect(parseAnimal('dragon')).toBe(DEFAULT_ANIMAL);
  expect(parseAnimal(undefined)).toBe(DEFAULT_ANIMAL);
  expect(parseAnimal(['fox', 'chick'])).toBe(DEFAULT_ANIMAL);
});

test('the picked animal is remembered', async () => {
  const storage = memoryStorage();
  expect(await loadAnimal(storage)).toBe(DEFAULT_ANIMAL);
  await saveAnimal('penguin', storage);
  expect(await loadAnimal(storage)).toBe('penguin');
});

test('broken storage never stops the player from picking', async () => {
  const storage = {
    getItem: () => Promise.reject(new Error('disk')),
    setItem: () => Promise.reject(new Error('disk')),
  };
  await expect(saveAnimal('fox', storage)).resolves.toBeUndefined();
  expect(await loadAnimal(storage)).toBe(DEFAULT_ANIMAL);
});
