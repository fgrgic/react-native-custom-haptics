import { Button, StyleSheet, Text, View } from 'react-native';
import { play, stop, useHaptics } from 'react-native-custom-haptics';

export default function App() {
  const { isRunning } = useHaptics();
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Custom haptics</Text>
      <Text>{isRunning ? 'Playing' : 'Ready'}</Text>
      <Button
        title="Build up"
        onPress={() => play(['light', 150, 'medium', 150, 'heavy'])}
      />
      <Button
        title="Countdown"
        onPress={() => play(['select', 1000, 'select', 1000, 'heavy'])}
      />
      <Button title="Stop" disabled={!isRunning} onPress={stop} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 20,
    backgroundColor: 'white',
  },
  title: { fontSize: 26, fontWeight: '600' },
});
