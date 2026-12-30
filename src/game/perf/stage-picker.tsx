import { useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnUI } from 'react-native-worklets';

import { STAGES } from '../config';
import type { World } from '../simulation/types';
import { setStartColumn } from '../simulation/world';

/**
 * For playtests: chooses the difficulty stage that runs start at. It applies at
 * once before a run, and otherwise from the next restart.
 */
export function StagePicker({ world }: { world: SharedValue<World> }) {
  const insets = useSafeAreaInsets();
  const [stage, setStage] = useState(0);

  const next = () => {
    const chosen = (stage + 1) % STAGES.length;
    const column = STAGES[chosen].firstColumn;
    setStage(chosen);
    scheduleOnUI(() => {
      'worklet';
      setStartColumn(world.get(), column);
    });
  };

  return (
    <Pressable
      style={[styles.button, { top: insets.top + 16 }]}
      onPress={next}
      testID="stage-picker"
      accessibilityRole="button">
      <Text style={styles.text}>Start: stage {stage + 1}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    position: 'absolute',
    // Expo Go's menu button sits at the top right.
    left: 12,
    backgroundColor: 'rgba(0,0,0,0.7)',
    borderRadius: 8,
    paddingHorizontal: 12,
    minHeight: 44,
    justifyContent: 'center',
  },
  text: {
    color: '#ffffff',
    fontWeight: '600',
  },
});
