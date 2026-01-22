import { randomUUID } from 'expo-crypto';
import { useCallback, useEffect, useRef, useState } from 'react';
import { motionService } from '../services/motion/MotionService';
import {
  CalibrationResult,
  MotionEvent,
  Penalty,
  PenaltyId,
  PenaltyType,
  SensitivityLevel,
} from '../types/session';

interface UseMotionDetectionOptions {
  sensitivity?: SensitivityLevel;
  onPenalty?: (penalty: Penalty) => void;
  enabled?: boolean;
}

interface UseMotionDetectionReturn {
  isCalibrating: boolean;
  isCalibrated: boolean;
  isDetecting: boolean;
  calibrationError: string | null;
  startCalibration: () => Promise<CalibrationResult>;
  startDetection: () => void;
  stopDetection: () => void;
  lastMotionEvent: MotionEvent | null;
}

export function useMotionDetection({
  sensitivity = 'medium',
  onPenalty,
  enabled = true,
}: UseMotionDetectionOptions = {}): UseMotionDetectionReturn {
  const [isCalibrating, setIsCalibrating] = useState(false);
  const [isCalibrated, setIsCalibrated] = useState(false);
  const [isDetecting, setIsDetecting] = useState(false);
  const [calibrationError, setCalibrationError] = useState<string | null>(null);
  const [lastMotionEvent, setLastMotionEvent] = useState<MotionEvent | null>(
    null
  );

  const onPenaltyRef = useRef(onPenalty);
  onPenaltyRef.current = onPenalty;

  // Handle motion events
  useEffect(() => {
    if (!enabled) return;

    const unsubscribe = motionService.subscribe((event) => {
      setLastMotionEvent(event);

      if (onPenaltyRef.current) {
        const penalty: Penalty = {
          id: randomUUID() as PenaltyId,
          type: PenaltyType.MOTION,
          timestamp: event.timestamp,
          motionData: {
            accelerationMagnitude:
              event.rawData.acceleration.x +
              event.rawData.acceleration.y +
              event.rawData.acceleration.z,
            rotationMagnitude:
              event.rawData.rotation.x +
              event.rawData.rotation.y +
              event.rawData.rotation.z,
            axis: event.axis,
          },
        };
        onPenaltyRef.current(penalty);
      }
    });

    return () => unsubscribe();
  }, [enabled]);

  const startCalibration = useCallback(async (): Promise<CalibrationResult> => {
    setIsCalibrating(true);
    setCalibrationError(null);

    try {
      const result = await motionService.calibrate();
      setIsCalibrated(result.success);
      if (!result.success) {
        setCalibrationError(result.message || 'Calibration failed');
      }
      return result;
    } finally {
      setIsCalibrating(false);
    }
  }, []);

  const startDetection = useCallback(() => {
    if (isCalibrated) {
      motionService.startDetection(sensitivity);
      setIsDetecting(true);
    }
  }, [isCalibrated, sensitivity]);

  const stopDetection = useCallback(() => {
    motionService.stopDetection();
    setIsDetecting(false);
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      motionService.stopDetection();
    };
  }, []);

  return {
    isCalibrating,
    isCalibrated,
    isDetecting,
    calibrationError,
    startCalibration,
    startDetection,
    stopDetection,
    lastMotionEvent,
  };
}
