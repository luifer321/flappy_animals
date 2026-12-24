import { useState } from 'react';
import { PixelRatio, Pressable, Share, StyleSheet, Text, View } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';

import { resetFrameStats, summarizeFrames, type FrameStats, type FrameSummary } from './frame-stats';

type Props = {
  stats: SharedValue<FrameStats>;
  autopilot: boolean;
  stress: boolean;
  onToggleAutopilot: () => void;
  onToggleStress: () => void;
};

function format(summary: FrameSummary, autopilot: boolean, stress: boolean): string {
  const ms = (value: number) => `${value.toFixed(2)} ms`;
  return [
    `autopilot ${autopilot ? 'on' : 'off'}, stress ${stress ? 'on' : 'off'}`,
    `${summary.frames} frames over ${summary.seconds.toFixed(0)} s (${summary.fps.toFixed(1)} fps)`,
    `interval p50 ${ms(summary.medianIntervalMs)}, p99 ${ms(summary.p99IntervalMs)}`,
    `late (>1.5x p50) ${(summary.lateRatio * 100).toFixed(3)} %`,
    `over 50 ms: ${summary.framesOver50}, longest ${ms(summary.maxIntervalMs)}`,
    `work p99 ${ms(summary.p99WorkMs)}, max ${ms(summary.maxWorkMs)}`,
    `screen scale ${PixelRatio.get()}${__DEV__ ? ', DEVELOPMENT BUILD (not valid)' : ''}`,
  ].join('\n');
}

/** Only reads the frame log when asked, so it adds no work while measuring. */
export function PerfPanel({ stats, autopilot, stress, onToggleAutopilot, onToggleStress }: Props) {
  const insets = useSafeAreaInsets();
  const [report, setReport] = useState<string | null>(null);

  const showSummary = (summary: FrameSummary) => setReport(format(summary, autopilot, stress));

  const requestReport = () => {
    scheduleOnUI(() => {
      'worklet';
      scheduleOnRN(showSummary, summarizeFrames(stats.get()));
    });
  };

  const reset = () => {
    setReport(null);
    scheduleOnUI(() => {
      'worklet';
      resetFrameStats(stats.get());
    });
  };

  return (
    <View style={[styles.root, { bottom: insets.bottom + 8 }]}>
      {report && (
        <View style={styles.report}>
          <Text style={styles.reportText} selectable>
            {report}
          </Text>
          <View style={styles.row}>
            <Button label="Share" onPress={() => Share.share({ message: report })} />
            <Button testID="perf-close" label="Close" onPress={() => setReport(null)} />
          </View>
        </View>
      )}
      <View style={styles.row}>
        <Button testID="perf-auto" label={autopilot ? 'Auto: on' : 'Auto: off'} onPress={onToggleAutopilot} />
        <Button testID="perf-stress" label={stress ? 'Stress: on' : 'Stress: off'} onPress={onToggleStress} />
        <Button testID="perf-reset" label="Reset" onPress={reset} />
        <Button testID="perf-report" label="Report" onPress={requestReport} />
      </View>
    </View>
  );
}

type ButtonProps = { label: string; onPress: () => void; testID?: string };

function Button({ label, onPress, testID }: ButtonProps) {
  return (
    <Pressable style={styles.button} onPress={onPress} testID={testID} accessibilityRole="button">
      <Text style={styles.buttonText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: {
    position: 'absolute',
    left: 8,
    right: 8,
    gap: 8,
    alignItems: 'center',
  },
  row: {
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
  },
  report: {
    alignSelf: 'stretch',
    backgroundColor: 'rgba(0,0,0,0.85)',
    borderRadius: 12,
    padding: 12,
    gap: 12,
  },
  reportText: {
    color: '#ffffff',
    fontSize: 13,
    lineHeight: 19,
  },
  button: {
    backgroundColor: 'rgba(0,0,0,0.7)',
    borderRadius: 8,
    paddingHorizontal: 12,
    minHeight: 44,
    justifyContent: 'center',
  },
  buttonText: {
    color: '#ffffff',
    fontWeight: '600',
  },
});
