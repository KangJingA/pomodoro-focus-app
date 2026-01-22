import { SensitivityLevel } from '../../types/session';

export interface MotionThreshold {
  accelerationDelta: number; // m/s²
  rotationDelta: number; // rad/s
  bufferWindow: number; // ms
  cooldownPeriod: number; // ms
}

export const MOTION_THRESHOLDS: Record<SensitivityLevel, MotionThreshold> = {
  low: {
    accelerationDelta: 0.5, // Significant movement
    rotationDelta: 0.3,
    bufferWindow: 200,
    cooldownPeriod: 2000,
  },
  medium: {
    accelerationDelta: 0.25,
    rotationDelta: 0.15,
    bufferWindow: 150,
    cooldownPeriod: 1500,
  },
  high: {
    accelerationDelta: 0.1, // Very sensitive
    rotationDelta: 0.08,
    bufferWindow: 100,
    cooldownPeriod: 1000,
  },
};
