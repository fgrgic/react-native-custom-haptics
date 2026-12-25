# react-native-custom-haptics

Play a sequence of taps and pauses in Expo Go on iOS and Android. No provider, config plugin, or native build required.

## Install

Already using 1.x? See [Migrating from 1.x](#migrating-from-1x).

In an Expo app with React 18 or later, run

```sh
npx expo install expo-haptics
npm install react-native-custom-haptics
```

## Play a sequence

```tsx
import { Button } from 'react-native';
import { play, stop } from 'react-native-custom-haptics';

export function Countdown() {
  return (
    <>
      <Button
        title="Start"
        onPress={() => play(['select', 1000, 'select', 1000, 'heavy'])}
      />
      <Button title="Stop" onPress={stop} />
    </>
  );
}
```

The first tap fires immediately. After a second, you feel another tap. A heavy impact follows one second later.

## Patterns

Alternate effects and pauses, starting with an effect. Each pause is a number of milliseconds.

| Effect | What you feel |
| --- | --- |
| `'light'`, `'medium'`, `'heavy'` | An impact at the chosen strength |
| `'select'` | A selection tick |
| `'vibrate'` | A vibration lasting about 400 ms |
| Number | A vibration of that many milliseconds on Android and about 400 ms on iOS |

In `play([80, 150, 'light'])`, the first number sets the vibration length. The second sets the pause **after** the vibration.

JavaScript timers control the pauses. Busy apps can delay taps. Hardware and system settings affect what you feel. Test on a physical phone.

## Playback

All screens share one player. Starting a sequence with `play()` or `trigger()` replaces the active one. Calling `stop()` from any screen stops playback across the app.

To wait half a second before the first tap, pass `delay` in milliseconds to `play` or the hook’s `trigger` function.

```ts
play(['light', 100, 'heavy'], { delay: 500 });
```

The delay defaults to zero. During the wait, `isRunning` is true. Call `stop()` or start another sequence to cancel the pending taps. Delays outside 0 to 2,147,483,647 ms reject with a `TypeError`.

- `play(pattern, options?)` starts a sequence. Its promise resolves when playback finishes or stops. Invalid steps reject with a `TypeError`. Native failures also reject the promise.
- `play(['heavy'], { platforms: ['android'] })` limits playback to Android. Empty patterns and excluded platforms leave current playback alone.
- `stop()` cancels upcoming steps and requests cancellation of an active vibration. It cannot undo a tap already sent to the device.

TypeScript users can import `HapticImpactType` for a single step and `HapticsOptions` for playback options.

### Show playback state with `useHaptics()`

Use `isRunning` to show a Stop button while any sequence is active, including during the initial delay.

```tsx
import { Button } from 'react-native';
import { useHaptics } from 'react-native-custom-haptics';

export function PlaybackButton() {
  const { trigger, stop, isRunning } = useHaptics();

  if (isRunning) {
    return <Button title="Stop" onPress={stop} />;
  }

  return (
    <Button
      title="Start"
      onPress={() => trigger(['select', 1000, 'select', 1000, 'heavy'])}
    />
  );
}
```

## Migrating from 1.x

You can keep `HapticsProvider`, `useHaptics()`, and your existing valid patterns. Version 2 requires React 18 or later. If your app still uses React 17, stay on 1.x until you upgrade React.

Keep `expo-haptics` installed and upgrade the package.

```sh
npm install react-native-custom-haptics@2
```

### Optional cleanup

You can remove the `HapticsProvider` wrapper. Keep the hook if your UI reads `isRunning`. If you only use `trigger`, you can simplify the call.

**Before** (still works in 2.x)

```tsx
import { Button } from 'react-native';
import { useHaptics } from 'react-native-custom-haptics';

export function TapButton() {
  const { trigger } = useHaptics();
  return <Button title="Tap" onPress={() => trigger(['light', 100, 'heavy'])} />;
}
```

**After**

```tsx
import { Button } from 'react-native';
import { play } from 'react-native-custom-haptics';

export function TapButton() {
  return <Button title="Tap" onPress={() => play(['light', 100, 'heavy'])} />;
}
```

To delay the first tap, pass `{ delay: 500 }` as the second argument to either function. A number at the start of a pattern still triggers a vibration.

### Behavior changes to check

- **Shared playback.** Separate providers now share [one player](#playback).
- **Vibration timing.** Pauses now start after the vibration ends. In `['vibrate', 100, 'heavy']`, the heavy tap fires about 500 ms after playback starts. On iOS, allow about 400 ms for each vibration, even with a custom duration.
- **Selection feedback.** The `'select'` step now uses Expo’s selection feedback. Check how it feels on a phone.
- **Validation and errors.** `trigger()` now returns the same promise as `play()`. Both reject invalid steps with a `TypeError` before playback starts. If you build patterns dynamically, check that every pause is a number and handle rejections.

## Example

See the [development guide](CONTRIBUTING.md) to run the Expo Go demo.

## License

[MIT](LICENSE)
