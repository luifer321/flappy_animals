import {
  Atlas,
  Canvas,
  Fill,
  FilterMode,
  Group,
  Image,
  Rect,
  Skia,
  useImage,
  type SkImage,
} from '@shopify/react-native-skia';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  ANIMAL_CHOICES,
  DEFAULT_ANIMAL,
  loadAnimal,
  saveAnimal,
  type AnimalName,
} from '@/game/animal-choice';
import { WORLD } from '@/game/config';
import { ANIMAL_CELL, ANIMALS } from '@/game/rendering/animals';
import { ENVIRONMENTS } from '@/game/rendering/environment';
import { fitWorld } from '@/game/rendering/layout';
import { POSE } from '@/game/rendering/pose';

const SAMPLING = { filter: FilterMode.Linear };
const SCENERY = ENVIRONMENTS[0];
/** About the largest size at which the atlas art still looks sharp. */
const PORTRAIT_SIZE = 92;
const PORTRAIT_TRANSFORM = [Skia.RSXform(PORTRAIT_SIZE / ANIMAL_CELL, 0, 0, 0)];
/** The same area the game draws in, so both screens line up. */
const PLAYFIELD = { x: 0, y: -1000, width: WORLD.width, height: 3000 };

/** The game's first environment, standing still. */
function Scenery() {
  const far = useImage(require('@/assets/game/meadow_far.png'));
  const near = useImage(require('@/assets/game/meadow_near.png'));
  const { width, height } = useWindowDimensions();
  const { scale, offsetX, offsetY } = fitWorld(width, height);

  const hills = (image: SkImage | null, { y, width: layerWidth }: { y: number; width: number }) => (
    <Image
      image={image}
      x={0}
      y={y}
      width={layerWidth}
      height={WORLD.groundY - y}
      fit="fill"
      sampling={SAMPLING}
    />
  );

  return (
    <Canvas style={StyleSheet.absoluteFill} opaque>
      <Fill color={SCENERY.sky} />
      <Group transform={[{ translateX: offsetX }, { translateY: offsetY }, { scale }]}>
        <Group clip={PLAYFIELD}>
          {hills(far, SCENERY.placements.far)}
          {hills(near, SCENERY.placements.near)}
          <Rect x={0} y={WORLD.groundY} width={WORLD.width} height={1000} color={SCENERY.ground} />
        </Group>
      </Group>
    </Canvas>
  );
}

/** The first screen: the player picks an animal and starts playing with it. */
export function AnimalSelectScreen() {
  const insets = useSafeAreaInsets();
  const atlas = useImage(require('@/assets/game/animals.png'));
  const [saved, setSaved] = useState<AnimalName | null>(null);
  const [picked, setPicked] = useState<AnimalName | null>(null);
  // A pick made before storage answers wins over the saved one.
  const selected = picked ?? saved ?? DEFAULT_ANIMAL;

  useEffect(() => {
    void loadAnimal().then(setSaved);
  }, []);

  const pick = (name: AnimalName) => {
    setPicked(name);
    void saveAnimal(name);
  };

  return (
    <View style={styles.root}>
      <Scenery />
      <View style={[styles.content, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
        <Text style={styles.title} accessibilityRole="header">
          Choose your animal
        </Text>
        <View style={styles.row} accessibilityRole="radiogroup">
          {ANIMAL_CHOICES.map(({ name, label }) => {
            const isSelected = name === selected;
            const sprites = ANIMALS.find((animal) => animal.name === name)?.sprites ?? [];
            return (
              <Pressable
                key={name}
                style={[styles.card, isSelected && styles.cardSelected]}
                onPress={() => pick(name)}
                testID={`animal-${name}`}
                accessibilityRole="radio"
                accessibilityLabel={`${label} the ${name}`}
                aria-checked={isSelected}>
                <Canvas style={styles.portrait}>
                  <Atlas
                    image={atlas}
                    sprites={sprites.slice(POSE.ready, POSE.ready + 1)}
                    transforms={PORTRAIT_TRANSFORM}
                    sampling={SAMPLING}
                  />
                </Canvas>
                <Text style={styles.name} numberOfLines={1} adjustsFontSizeToFit>
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <Pressable
          style={({ pressed }) => [styles.play, pressed && styles.pressed]}
          onPress={() => router.navigate({ pathname: '/play', params: { animal: selected } })}
          testID="play"
          accessibilityRole="button">
          <Text style={styles.playText}>Play</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 28,
    paddingHorizontal: 12,
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    textAlign: 'center',
    color: '#16324f',
  },
  row: {
    flexDirection: 'row',
    gap: 8,
    width: '100%',
    maxWidth: 420,
  },
  card: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    borderRadius: 16,
    borderWidth: 4,
    borderColor: 'transparent',
    backgroundColor: 'rgba(255,255,255,0.55)',
  },
  cardSelected: {
    borderColor: '#16324f',
    backgroundColor: '#ffffff',
  },
  portrait: {
    width: PORTRAIT_SIZE,
    height: PORTRAIT_SIZE,
  },
  name: {
    marginTop: 4,
    fontSize: 18,
    fontWeight: '700',
    color: '#16324f',
  },
  play: {
    minWidth: 180,
    alignItems: 'center',
    paddingHorizontal: 32,
    paddingVertical: 14,
    borderRadius: 16,
    backgroundColor: '#16324f',
  },
  pressed: {
    opacity: 0.8,
  },
  playText: {
    fontSize: 24,
    fontWeight: '800',
    color: '#ffffff',
  },
});
