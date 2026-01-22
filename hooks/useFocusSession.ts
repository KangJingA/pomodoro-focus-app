import { randomUUID } from 'expo-crypto';
import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useSessionStore } from '../store/useSessionStore';
import { useSettingsStore } from '../store/useSettingsStore';
import {
  FocusSession,
  MotionCalibration,
  Penalty,
  PenaltyId,
  PenaltyType,
  SessionId,
  SessionPhase,
  SessionStatus,
} from '../types/session';
import { useAppState } from './useAppState';
import { useMotionDetection } from './useMotionDetection';
import { useTimer } from './useTimer';
import { useTouchDetection } from './useTouchDetection';

interface UseFocusSessionOptions {
  duration: number; // seconds
  maxPenalties?: number;
  onSessionEnd?: (session: FocusSession) => void;
}

export function useFocusSession({
  duration,
  maxPenalties = 5,
  onSessionEnd,
}: UseFocusSessionOptions) {
  const [session, setSession] = useState<FocusSession | null>(null);
  const [phase, setPhase] = useState<SessionPhase>('idle');
  const [countdown, setCountdown] = useState(0.5);
  const sessionRef = useRef<FocusSession | null>(null);
  const phaseRef = useRef<SessionPhase>('idle');
  const timeRemainingRef = useRef<number>(duration);

  const { saveSession } = useSessionStore();
  const {
    motionSensitivity,
    touchDetectionEnabled,
    hapticFeedbackEnabled,
  } = useSettingsStore();

  // Keep refs in sync for callbacks
  useEffect(() => {
    sessionRef.current = session;
  }, [session]);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  // Haptic feedback helper
  const triggerHaptic = useCallback(
    (style: 'light' | 'medium' | 'heavy') => {
      if (!hapticFeedbackEnabled) return;
      const impactStyle =
        style === 'light'
          ? Haptics.ImpactFeedbackStyle.Light
          : style === 'medium'
            ? Haptics.ImpactFeedbackStyle.Medium
            : Haptics.ImpactFeedbackStyle.Heavy;
      Haptics.impactAsync(impactStyle);
    },
    [hapticFeedbackEnabled]
  );

  // Handle penalty from any source
  const handlePenalty = useCallback(
    (penalty: Penalty) => {
      if (phaseRef.current !== 'active' || !sessionRef.current) return;

      setSession((prev) => {
        if (!prev) return prev;

        const newPenalties = [...prev.penalties, penalty];
        const shouldEnd = newPenalties.length >= maxPenalties;

        // Trigger haptic feedback
        triggerHaptic(shouldEnd ? 'heavy' : 'medium');

        return {
          ...prev,
          penalties: newPenalties,
          status: shouldEnd ? SessionStatus.FAILED : SessionStatus.IN_PROGRESS,
        };
      });
    },
    [maxPenalties, triggerHaptic]
  );

  // Motion detection
  const {
    isCalibrating,
    isCalibrated,
    startCalibration,
    startDetection: startMotionDetection,
    stopDetection: stopMotionDetection,
  } = useMotionDetection({
    sensitivity: motionSensitivity,
    onPenalty: handlePenalty,
    enabled: phase === 'active',
  });

  // Touch detection
  const { panHandlers } = useTouchDetection({
    onPenalty: handlePenalty,
    enabled: phase === 'active' && touchDetectionEnabled,
  });

  // Timer
  const {
    timeRemaining,
    isRunning,
    progress,
    start: startTimer,
    pause: pauseTimer,
  } = useTimer({
    initialTime: duration,
    onComplete: () => endSession(SessionStatus.COMPLETED),
  });

  // Keep timeRemaining ref in sync for endSession callback
  useEffect(() => {
    timeRemainingRef.current = timeRemaining;
  }, [timeRemaining]);

  // App state handling
  useAppState({
    onBackground: () => {
      if (phaseRef.current === 'active') {
        // Add background penalty
        const penalty: Penalty = {
          id: randomUUID() as PenaltyId,
          type: PenaltyType.APP_BACKGROUND,
          timestamp: Date.now(),
        };
        handlePenalty(penalty);
      }
    },
  });

  // End session
  const endSession = useCallback(
    (status: SessionStatus) => {
      if (phaseRef.current !== 'active' && phaseRef.current !== 'countdown') return;

      setPhase('ended');
      pauseTimer();
      stopMotionDetection();

      // Create final session
      const currentSession = sessionRef.current;
      if (!currentSession) return;

      const finalSession: FocusSession = {
        ...currentSession,
        actualDuration: duration - timeRemainingRef.current,
        endTime: Date.now(),
        status,
      };

      // Update local state
      setSession(finalSession);

      // Save to storage (outside of setState to avoid updating other components during render)
      saveSession(finalSession);

      // Callback
      onSessionEnd?.(finalSession);
    },
    [
      duration,
      pauseTimer,
      stopMotionDetection,
      saveSession,
      onSessionEnd,
    ]
  );

  // Watch for session failure
  useEffect(() => {
    if (
      session?.penalties.length === maxPenalties &&
      phase === 'active'
    ) {
      endSession(SessionStatus.FAILED);
    }
  }, [session?.penalties.length, maxPenalties, phase, endSession]);

  // Start session flow
  const startSession = useCallback(async () => {
    // Create empty calibration placeholder
    const emptyCalibration: MotionCalibration = {
      timestamp: 0,
      accelerometer: { x: 0, y: 0, z: 0 },
      gyroscope: { x: 0, y: 0, z: 0 },
      orientation: 'face-up',
    };

    // Initialize session
    const newSession: FocusSession = {
      id: randomUUID() as SessionId,
      plannedDuration: duration,
      actualDuration: 0,
      startTime: Date.now(),
      endTime: null,
      status: SessionStatus.IN_PROGRESS,
      penalties: [],
      maxPenalties,
      calibration: emptyCalibration,
    };

    setSession(newSession);
    setPhase('calibrating');

    // Calibrate motion sensors
    const calibrationResult = await startCalibration();

    if (!calibrationResult.success) {
      setPhase('idle');
      return { success: false, error: calibrationResult.message };
    }

    // Update session with calibration data
    setSession((prev) =>
      prev
        ? {
            ...prev,
            calibration: calibrationResult.baseline,
          }
        : prev
    );

    // Brief countdown before starting
    setPhase('countdown');
    setCountdown(3);

    // Countdown
    await new Promise<void>((resolve) => {
      let count = 3;
      const interval = setInterval(() => {
        count--;
        setCountdown(count);
        if (count <= 0) {
          clearInterval(interval);
          resolve();
        }
      }, 1000);
    });

    // Start active session
    setPhase('active');
    startTimer();
    startMotionDetection();

    return { success: true };
  }, [
    duration,
    maxPenalties,
    startCalibration,
    startTimer,
    startMotionDetection,
  ]);

  // Cancel session
  const cancelSession = useCallback(() => {
    endSession(SessionStatus.CANCELLED);
  }, [endSession]);

  return {
    session,
    phase,
    countdown,
    timeRemaining,
    progress,
    isCalibrating,
    isRunning,
    penalties: session?.penalties ?? [],
    penaltyCount: session?.penalties.length ?? 0,
    maxPenalties,

    // Actions
    startSession,
    cancelSession,

    // Touch handlers for the focus screen
    panHandlers,
  };
}
