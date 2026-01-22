import { randomUUID } from 'expo-crypto';
import { useCallback, useMemo, useRef } from 'react';
import { GestureResponderEvent, PanResponder } from 'react-native';
import { Penalty, PenaltyId, PenaltyType } from '../types/session';

interface UseTouchDetectionOptions {
  onPenalty?: (penalty: Penalty) => void;
  enabled?: boolean;
  cooldownMs?: number;
}

export function useTouchDetection({
  onPenalty,
  enabled = true,
  cooldownMs = 1000,
}: UseTouchDetectionOptions = {}) {
  const lastTouchRef = useRef<number>(0);
  const touchStartRef = useRef<number>(0);
  const touchCountRef = useRef<number>(0);
  const onPenaltyRef = useRef(onPenalty);
  const enabledRef = useRef(enabled);

  // Keep refs in sync
  onPenaltyRef.current = onPenalty;
  enabledRef.current = enabled;

  const handleTouch = useCallback(
    (_event: GestureResponderEvent) => {
      if (!enabledRef.current || !onPenaltyRef.current) return;

      const now = Date.now();

      // Enforce cooldown
      if (now - lastTouchRef.current < cooldownMs) {
        touchCountRef.current++;
        return;
      }

      lastTouchRef.current = now;

      const penalty: Penalty = {
        id: randomUUID() as PenaltyId,
        type: PenaltyType.TOUCH,
        timestamp: now,
        touchData: {
          touchCount: touchCountRef.current + 1,
          duration: now - touchStartRef.current,
        },
      };

      touchCountRef.current = 0;
      onPenaltyRef.current(penalty);
    },
    [cooldownMs]
  );

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => enabledRef.current,
        onMoveShouldSetPanResponder: () => enabledRef.current,
        onPanResponderGrant: (event) => {
          touchStartRef.current = Date.now();
          handleTouch(event);
        },
        onPanResponderMove: () => {
          // Track continuous touch but don't trigger more penalties
          touchCountRef.current++;
        },
      }),
    [handleTouch]
  );

  return {
    panHandlers: panResponder.panHandlers,
  };
}
