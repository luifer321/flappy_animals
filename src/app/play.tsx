import { useLocalSearchParams } from 'expo-router';

import { parseAnimal } from '@/game/animal-choice';
import { GameScreen } from '@/game/game-screen';

export default function Play() {
  const { animal } = useLocalSearchParams();
  return <GameScreen animalName={parseAnimal(animal)} />;
}
