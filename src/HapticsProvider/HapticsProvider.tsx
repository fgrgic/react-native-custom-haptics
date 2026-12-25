import React from 'react';
import { isRunning, play, stop, subscribe } from '../playback';

export function HapticsProvider({ children }: { children?: React.ReactNode }) {
  return <>{children}</>;
}

export function useHaptics() {
  return {
    trigger: play,
    stop,
    isRunning: React.useSyncExternalStore(subscribe, isRunning, () => false),
  };
}
