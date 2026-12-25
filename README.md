# react-native-custom-haptics

Play a sequence of taps and pauses in Expo Go on iOS and Android. No provider, config plugin, or native build required.

## Install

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

- `play(pattern, options?)` starts a sequence and replaces any active one. Its promise resolves when playback finishes or stops. Invalid steps reject with a `TypeError`. Native failures also reject the promise.
- `play(['heavy'], { platforms: ['android'] })` limits playback to Android. Empty patterns and excluded platforms leave current playback alone.
- `stop()` cancels upcoming steps and requests cancellation of an active vibration. It cannot undo a tap already sent to the device.
- `useHaptics()` returns `{ trigger, stop, isRunning }`. Use it when your UI needs playback state. `trigger` calls the same player as `play`.

TypeScript users can import `HapticImpactType` for a single step and `HapticsOptions` for playback options.

## Migrating from 1.x

Remove the `HapticsProvider` wrapper when convenient. It still renders children. All screens now share one player, even across providers. Starting a new sequence interrupts the previous one. Call `stop()` on unmount if playback should end when you leave a screen.

The hook requires React 18 or newer. Selection steps now use Expo's selection feedback. Vibrations finish before the next pause begins.

## Example

See the [development guide](CONTRIBUTING.md) to run the Expo Go demo.

## License

[MIT](LICENSE)
