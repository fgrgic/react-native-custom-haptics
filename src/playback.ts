import * as Haptics from 'expo-haptics';
import { Platform, Vibration } from 'react-native';
import type { Impact, HapticsOptions } from './HapticsProvider/types';

const styles = {
  light: Haptics.ImpactFeedbackStyle.Light,
  medium: Haptics.ImpactFeedbackStyle.Medium,
  heavy: Haptics.ImpactFeedbackStyle.Heavy,
};

type Playback = { cancelWait?: () => void; vibrating?: boolean };
let current: Playback | undefined;
const listeners = new Set<() => void>();

export const isRunning = () => current !== undefined;

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function replace(next?: Playback) {
  const previous = current;
  current = next;
  previous?.cancelWait?.();
  if (previous?.vibrating) Vibration.cancel();
  if (!!previous !== !!next) listeners.forEach((listener) => listener());
}

export function stop() {
  replace();
}

function wait(run: Playback, ms: number) {
  return new Promise<void>((resolve) => {
    const timeout = setTimeout(resolve, ms);
    run.cancelWait = () => {
      clearTimeout(timeout);
      resolve();
    };
  });
}

export async function play(
  pattern: readonly Impact[],
  options?: HapticsOptions
) {
  const os = Platform.OS;
  if (os !== 'ios' && os !== 'android') return;
  if (options?.platforms && !options.platforms.includes(os)) return;
  if (!pattern.length) return;

  const steps = [...pattern];
  for (const [index, step] of steps.entries()) {
    if (
      typeof step === 'number' &&
      Number.isFinite(step) &&
      step >= 0 &&
      step <= 2147483647
    )
      continue;
    if (
      index % 2 === 0 &&
      typeof step === 'string' &&
      ['light', 'medium', 'heavy', 'select', 'vibrate'].includes(step)
    )
      continue;
    throw new TypeError(`Invalid haptic step at index ${index}`);
  }

  const run: Playback = {};
  replace(run);
  try {
    for (const [index, step] of steps.entries()) {
      if (current !== run) return;
      if (index % 2 === 1) {
        await wait(run, step as number);
      } else if (typeof step === 'number' || step === 'vibrate') {
        const duration = step === 'vibrate' || os === 'ios' ? 400 : step;
        Vibration.vibrate(duration);
        run.vibrating = true;
        await wait(run, duration);
        run.vibrating = false;
      } else if (step === 'select') {
        await Haptics.selectionAsync();
      } else {
        await Haptics.impactAsync(styles[step]);
      }
    }
  } finally {
    if (current === run) replace();
  }
}
