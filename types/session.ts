// Branded types for type safety
export type SessionId = string & { readonly brand: unique symbol };
export type PenaltyId = string & { readonly brand: unique symbol };
export type UserId = string & { readonly brand: unique symbol };

// Penalty types
export enum PenaltyType {
  MOTION = 'MOTION',
  TOUCH = 'TOUCH',
  APP_BACKGROUND = 'APP_BACKGROUND',
}

// Session status
export enum SessionStatus {
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
  CANCELLED = 'CANCELLED',
}

// Sensitivity levels for motion detection
export type SensitivityLevel = 'low' | 'medium' | 'high';

// 3D vector for sensor data
export interface Vector3D {
  x: number;
  y: number;
  z: number;
}

// Device orientation at calibration
export type DeviceOrientation =
  | 'portrait'
  | 'portrait-upside-down'
  | 'landscape-left'
  | 'landscape-right'
  | 'face-up'
  | 'face-down';

// Motion calibration baseline
export interface MotionCalibration {
  timestamp: number;
  accelerometer: Vector3D;
  gyroscope: Vector3D;
  orientation: DeviceOrientation;
}

// Individual penalty record
export interface Penalty {
  id: PenaltyId;
  type: PenaltyType;
  timestamp: number;
  motionData?: {
    accelerationMagnitude: number;
    rotationMagnitude: number;
    axis: 'x' | 'y' | 'z' | 'multi';
  };
  touchData?: {
    touchCount: number;
    duration: number;
  };
}

// Focus session record
export interface FocusSession {
  id: SessionId;
  plannedDuration: number; // seconds
  actualDuration: number; // seconds
  startTime: number; // Unix timestamp ms
  endTime: number | null;
  status: SessionStatus;
  penalties: Penalty[];
  maxPenalties: number; // default 5
  calibration: MotionCalibration;
  userId?: UserId; // future leaderboard
  syncStatus?: 'local' | 'synced' | 'pending';
  lastSyncedAt?: number;
}

// Session statistics (computed)
export interface SessionStatistics {
  totalSessions: number;
  completedSessions: number;
  failedSessions: number;
  totalFocusTime: number; // seconds
  averageSessionDuration: number;
  averagePenaltiesPerSession: number;
  longestStreak: number;
  currentStreak: number;
  penaltyBreakdown: Record<PenaltyType, number>;
}

// User settings
export interface UserSettings {
  defaultDuration: number; // seconds, default 25 * 60
  motionSensitivity: SensitivityLevel;
  touchDetectionEnabled: boolean;
  hapticFeedbackEnabled: boolean;
  soundEnabled: boolean;
  displayName?: string;
  avatarUrl?: string;
}

// Motion event from sensors
export interface MotionEvent {
  type: 'acceleration' | 'rotation' | 'combined';
  magnitude: number;
  axis: 'x' | 'y' | 'z' | 'multi';
  timestamp: number;
  rawData: {
    acceleration: Vector3D;
    rotation: Vector3D;
  };
}

// Calibration result
export interface CalibrationResult {
  baseline: MotionCalibration;
  noiseFloor: {
    acceleration: number;
    rotation: number;
  };
  success: boolean;
  message?: string;
}

// Session phase during focus
export type SessionPhase = 'idle' | 'calibrating' | 'countdown' | 'active' | 'ended';
