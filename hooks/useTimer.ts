import { useState, useCallback, useRef, useEffect } from 'react';

interface UseTimerOptions {
  initialTime: number; // seconds
  onComplete?: () => void;
  onTick?: (remaining: number) => void;
}

interface UseTimerReturn {
  timeRemaining: number;
  isRunning: boolean;
  progress: number; // 0-1
  start: () => void;
  pause: () => void;
  resume: () => void;
  reset: () => void;
  setTime: (time: number) => void;
}

export function useTimer({
  initialTime,
  onComplete,
  onTick,
}: UseTimerOptions): UseTimerReturn {
  const [timeRemaining, setTimeRemaining] = useState(initialTime);
  const [isRunning, setIsRunning] = useState(false);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const initialTimeRef = useRef(initialTime);

  const clearTimer = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const start = useCallback(() => {
    if (isRunning) return;

    setIsRunning(true);
    intervalRef.current = setInterval(() => {
      setTimeRemaining((prev) => {
        const newTime = prev - 1;
        onTick?.(newTime);

        if (newTime <= 0) {
          clearTimer();
          setIsRunning(false);
          onComplete?.();
          return 0;
        }
        return newTime;
      });
    }, 1000);
  }, [isRunning, onComplete, onTick, clearTimer]);

  const pause = useCallback(() => {
    clearTimer();
    setIsRunning(false);
  }, [clearTimer]);

  const resume = useCallback(() => {
    if (!isRunning && timeRemaining > 0) {
      start();
    }
  }, [isRunning, timeRemaining, start]);

  const reset = useCallback(() => {
    clearTimer();
    setIsRunning(false);
    setTimeRemaining(initialTimeRef.current);
  }, [clearTimer]);

  const setTime = useCallback((time: number) => {
    initialTimeRef.current = time;
    setTimeRemaining(time);
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => clearTimer();
  }, [clearTimer]);

  // Update initial time if it changes
  useEffect(() => {
    if (!isRunning) {
      initialTimeRef.current = initialTime;
      setTimeRemaining(initialTime);
    }
  }, [initialTime, isRunning]);

  const progress = 1 - timeRemaining / initialTimeRef.current;

  return {
    timeRemaining,
    isRunning,
    progress: Math.min(1, Math.max(0, progress)),
    start,
    pause,
    resume,
    reset,
    setTime,
  };
}
