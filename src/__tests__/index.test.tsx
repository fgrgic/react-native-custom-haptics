import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import * as Haptics from 'expo-haptics';
import { Platform, Vibration } from 'react-native';
import { play, stop } from '../index';
import { isRunning, subscribe } from '../playback';

vi.mock('expo-haptics', () => ({
  ImpactFeedbackStyle: { Light: 'L', Medium: 'M', Heavy: 'H' },
  impactAsync: vi.fn(),
  selectionAsync: vi.fn(),
}));
vi.mock('react-native', () => ({
  Platform: { OS: 'android' },
  Vibration: { vibrate: vi.fn(), cancel: vi.fn() },
}));

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  stop();
  vi.useRealTimers();
  vi.clearAllMocks();
});

it('plays impacts in order and reports playback changes', async () => {
  const states: boolean[] = [];
  const unsubscribe = subscribe(() => states.push(isRunning()));
  const done = play(['select', 50, 'light', 100, 'medium', 50, 'heavy']);
  expect(Haptics.selectionAsync).toHaveBeenCalledOnce();
  await vi.advanceTimersByTimeAsync(49);
  expect(Haptics.impactAsync).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(1);
  expect(Haptics.impactAsync).toHaveBeenCalledWith('L');
  await vi.runAllTimersAsync();
  await done;
  unsubscribe();
  expect(vi.mocked(Haptics.impactAsync).mock.calls).toEqual([
    ['L'],
    ['M'],
    ['H'],
  ]);
  expect(states).toEqual([true, false]);
});

it('cancels a pause and settles the promise', async () => {
  const done = play(['light', 500, 'select']);
  await vi.advanceTimersByTimeAsync(1);
  stop();
  await done;
  expect(vi.getTimerCount()).toBe(0);
  expect(Haptics.selectionAsync).not.toHaveBeenCalled();
});

it('keeps the replacement active when an old impact resolves', async () => {
  const first = play(['heavy', 10, 'select']);
  const next = play([100, 10, 'light']);
  await first;
  expect(isRunning()).toBe(true);
  stop();
  await next;
  expect(Vibration.cancel).toHaveBeenCalledOnce();
  expect(Haptics.selectionAsync).not.toHaveBeenCalled();
  expect(Haptics.impactAsync).toHaveBeenCalledOnce();
});

it('skips excluded platforms without interrupting playback', async () => {
  const done = play(['vibrate']);
  await play(['select'], { platforms: ['ios'] });
  expect(Vibration.vibrate).toHaveBeenCalledWith(400);
  expect(Haptics.selectionAsync).not.toHaveBeenCalled();
  expect(isRunning()).toBe(true);
  await vi.runAllTimersAsync();
  await done;
});

it('rejects invalid timings before playing', async () => {
  for (const delay of [-1, NaN, Infinity, 'heavy' as const]) {
    await expect(play(['light', delay])).rejects.toThrow(TypeError);
  }
  expect(Haptics.impactAsync).not.toHaveBeenCalled();
});

it('resets playback after a native error', async () => {
  vi.mocked(Haptics.selectionAsync).mockRejectedValueOnce(new Error('failed'));
  await expect(play(['select'])).rejects.toThrow('failed');
  expect(isRunning()).toBe(false);
});

it.each([
  ['ios', 400],
  ['android', 80],
] as const)(
  'waits for vibration plus the pause on %s',
  async (os, duration) => {
    const original = Platform.OS;
    try {
      Object.assign(Platform, { OS: os });
      const done = play([80, 20, 'select']);
      expect(Vibration.vibrate).toHaveBeenCalledWith(duration);
      await vi.advanceTimersByTimeAsync(duration + 19);
      expect(Haptics.selectionAsync).not.toHaveBeenCalled();
      await vi.advanceTimersByTimeAsync(1);
      await done;
      expect(Haptics.selectionAsync).toHaveBeenCalledOnce();
    } finally {
      Object.assign(Platform, { OS: original });
    }
  }
);

it('waits once before the first effect and preserves subsequent pauses', async () => {
  const done = play(['select', 100, 'heavy'], { delay: 500 });
  expect(isRunning()).toBe(true);
  await vi.advanceTimersByTimeAsync(499);
  expect(Haptics.selectionAsync).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(1);
  expect(Haptics.selectionAsync).toHaveBeenCalledOnce();
  await vi.advanceTimersByTimeAsync(99);
  expect(Haptics.impactAsync).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(1);
  await done;
  expect(Haptics.impactAsync).toHaveBeenCalledWith('H');
});

it.each(['stop', 'replace'])('can %s a delayed sequence', async (action) => {
  const done = play([80], { delay: 500 });
  if (action === 'stop') stop();
  else await play(['select'], { delay: 0 });
  await done;
  expect(vi.getTimerCount()).toBe(0);
  expect(Vibration.vibrate).not.toHaveBeenCalled();
  expect(Haptics.selectionAsync).toHaveBeenCalledTimes(
    action === 'stop' ? 0 : 1
  );
  expect(isRunning()).toBe(false);
});

it('rejects invalid delays without interrupting playback', async () => {
  const done = play(['select'], { delay: 100 });
  for (const delay of [-1, NaN, Infinity, 2147483648]) {
    await expect(play(['heavy'], { delay })).rejects.toThrow(TypeError);
  }
  await vi.runAllTimersAsync();
  await done;
  expect(Haptics.selectionAsync).toHaveBeenCalledOnce();
  expect(Haptics.impactAsync).not.toHaveBeenCalled();
});
