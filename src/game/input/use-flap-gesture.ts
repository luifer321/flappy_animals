import { GestureStateManager, useManualGesture } from 'react-native-gesture-handler';
import type { SharedValue } from 'react-native-reanimated';

import type { World } from '../simulation/types';
import { queueFlap } from '../simulation/world';

/** Flaps as soon as a finger touches the screen, without waiting for release. */
export function useFlapGesture(world: SharedValue<World>) {
  return useManualGesture({
    onTouchesDown: () => {
      'worklet';
      queueFlap(world.get());
    },
    onTouchesUp: (event) => {
      'worklet';
      if (event.numberOfTouches === 0) GestureStateManager.fail(event.handlerTag);
    },
    onTouchesCancel: (event) => {
      'worklet';
      if (event.numberOfTouches === 0) GestureStateManager.fail(event.handlerTag);
    },
  });
}
