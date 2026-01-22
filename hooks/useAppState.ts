import { useEffect, useRef, useCallback } from 'react';
import { AppState, AppStateStatus } from 'react-native';

interface UseAppStateOptions {
  onBackground?: () => void;
  onForeground?: () => void;
  onInactive?: () => void;
}

export function useAppState({
  onBackground,
  onForeground,
  onInactive,
}: UseAppStateOptions = {}) {
  const appStateRef = useRef<AppStateStatus>(AppState.currentState);

  const handleAppStateChange = useCallback(
    (nextAppState: AppStateStatus) => {
      const prevState = appStateRef.current;

      // App went to background
      if (
        prevState.match(/active|inactive/) &&
        nextAppState === 'background'
      ) {
        onBackground?.();
      }

      // App came to foreground
      if (
        prevState.match(/background|inactive/) &&
        nextAppState === 'active'
      ) {
        onForeground?.();
      }

      // App became inactive (e.g., control center, notification panel)
      if (nextAppState === 'inactive') {
        onInactive?.();
      }

      appStateRef.current = nextAppState;
    },
    [onBackground, onForeground, onInactive]
  );

  useEffect(() => {
    const subscription = AppState.addEventListener(
      'change',
      handleAppStateChange
    );
    return () => subscription.remove();
  }, [handleAppStateChange]);

  return {
    currentState: appStateRef.current,
  };
}
