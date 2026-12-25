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

function isDuration(value: unknown) {
  return typeof value === 'number' && value >= 0 && value <= 2147483647;
}

export async function play(
  pattern: readonly Impact[],
  options?: HapticsOptions
) {
  const os = Platform.OS;
  if (os !== 'ios' && os !== 'android') return;
  if (options?.platforms && !options.platforms.includes(os)) return;
  if (!pattern.length) return;

  const { delay = 0 } = options ?? {};
  if (!isDuration(delay)) throw new TypeError('Invalid haptic delay');

  const steps = [...pattern];
  for (const [index, step] of steps.entries()) {
    if (isDuration(step)) continue;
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
    if (delay > 0) await wait(run, delay);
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
