import AsyncStorage from '@react-native-async-storage/async-storage';

const ANIMAL_KEY = 'flappy_animals.animal';

/**
 * Every animal can be picked from the first launch. The art bible calls the
 * penguin and the fox unlocks, but there is no rule for that yet.
 */
export const ANIMAL_CHOICES = [
  { name: 'chick', label: 'Pip' },
  { name: 'penguin', label: 'Waddle' },
  { name: 'fox', label: 'Rusty' },
] as const;

export type AnimalName = (typeof ANIMAL_CHOICES)[number]['name'];

export const DEFAULT_ANIMAL: AnimalName = 'chick';

/** Turns a stored value or a route parameter into an animal that exists. */
export function parseAnimal(value: unknown): AnimalName {
  return ANIMAL_CHOICES.find(({ name }) => name === value)?.name ?? DEFAULT_ANIMAL;
}

type Storage = Pick<typeof AsyncStorage, 'getItem' | 'setItem'>;

/** The animal picked last time. A storage failure only loses the memory of it. */
export async function loadAnimal(storage: Storage = AsyncStorage): Promise<AnimalName> {
  try {
    return parseAnimal(await storage.getItem(ANIMAL_KEY));
  } catch {
    return DEFAULT_ANIMAL;
  }
}

export async function saveAnimal(
  name: AnimalName,
  storage: Storage = AsyncStorage
): Promise<void> {
  try {
    await storage.setItem(ANIMAL_KEY, name);
  } catch {
    // The choice still applies to this session.
  }
}
