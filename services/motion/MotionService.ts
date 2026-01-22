import { Accelerometer, Gyroscope } from 'expo-sensors';
import { Subscription } from 'expo-sensors/build/Pedometer';
import {
  Vector3D,
  MotionCalibration,
  DeviceOrientation,
  MotionEvent,
  CalibrationResult,
  SensitivityLevel,
} from '../../types/session';
import { MOTION_THRESHOLDS, MotionThreshold } from './MotionThresholds';

interface SensorReading extends Vector3D {
  timestamp: number;
}

type MotionEventCallback = (event: MotionEvent) => void;

class MotionService {
  private accelerometerSub: Subscription | null = null;
  private gyroscopeSub: Subscription | null = null;

  private baseline: MotionCalibration | null = null;
  private noiseFloor = { acceleration: 0.05, rotation: 0.02 };

  private lastPenaltyTime = 0;
  private isActive = false;

  private listeners: MotionEventCallback[] = [];

  private accelerometerBuffer: SensorReading[] = [];
  private gyroscopeBuffer: SensorReading[] = [];
  private currentThresholds: MotionThreshold = MOTION_THRESHOLDS.medium;
  private lastAnalysisTime = 0;

  /**
   * Subscribe to motion events
   */
  subscribe(callback: MotionEventCallback): () => void {
    this.listeners.push(callback);
    return () => {
      this.listeners = this.listeners.filter((cb) => cb !== callback);
    };
  }

  /**
   * Emit motion event to all listeners
   */
  private emit(event: MotionEvent): void {
    this.listeners.forEach((cb) => cb(event));
  }

  /**
   * Calibrate sensors for 2 seconds to establish baseline
   */
  async calibrate(): Promise<CalibrationResult> {
    return new Promise((resolve) => {
      const accelerometerReadings: SensorReading[] = [];
      const gyroscopeReadings: SensorReading[] = [];

      const calibrationDuration = 2000; // 2 seconds

      // Set update intervals
      Accelerometer.setUpdateInterval(16); // ~60Hz
      Gyroscope.setUpdateInterval(16);

      // Collect accelerometer data
      const accelSub = Accelerometer.addListener(({ x, y, z }) => {
        accelerometerReadings.push({ x, y, z, timestamp: Date.now() });
      });

      // Collect gyroscope data
      const gyroSub = Gyroscope.addListener(({ x, y, z }) => {
        gyroscopeReadings.push({ x, y, z, timestamp: Date.now() });
      });

      // After calibration period, compute baseline
      setTimeout(() => {
        accelSub.remove();
        gyroSub.remove();

        if (accelerometerReadings.length < 50 || gyroscopeReadings.length < 50) {
          resolve({
            baseline: this.createEmptyBaseline(),
            noiseFloor: this.noiseFloor,
            success: false,
            message: 'Insufficient sensor data. Please ensure sensors are available.',
          });
          return;
        }

        // Calculate averages for baseline
        const accelBaseline = this.calculateAverage(accelerometerReadings);
        const gyroBaseline = this.calculateAverage(gyroscopeReadings);

        // Calculate noise floor (standard deviation)
        const accelNoise = this.calculateStdDev(accelerometerReadings, accelBaseline);
        const gyroNoise = this.calculateStdDev(gyroscopeReadings, gyroBaseline);

        this.baseline = {
          timestamp: Date.now(),
          accelerometer: accelBaseline,
          gyroscope: gyroBaseline,
          orientation: this.detectOrientation(accelBaseline),
        };

        // Set noise floor with 2x margin
        this.noiseFloor = {
          acceleration: Math.max(accelNoise * 2, 0.02),
          rotation: Math.max(gyroNoise * 2, 0.01),
        };

        resolve({
          baseline: this.baseline,
          noiseFloor: this.noiseFloor,
          success: true,
        });
      }, calibrationDuration);
    });
  }

  /**
   * Start motion detection
   */
  startDetection(sensitivity: SensitivityLevel = 'medium'): void {
    if (this.isActive || !this.baseline) {
      console.warn('Motion detection already active or not calibrated');
      return;
    }

    this.currentThresholds = MOTION_THRESHOLDS[sensitivity];
    this.isActive = true;
    this.lastPenaltyTime = 0;
    this.accelerometerBuffer = [];
    this.gyroscopeBuffer = [];
    this.lastAnalysisTime = Date.now();

    // Set update intervals
    Accelerometer.setUpdateInterval(16);
    Gyroscope.setUpdateInterval(16);

    // Start listening to accelerometer
    this.accelerometerSub = Accelerometer.addListener(({ x, y, z }) => {
      this.accelerometerBuffer.push({ x, y, z, timestamp: Date.now() });
      this.processBuffers();
    });

    // Start listening to gyroscope
    this.gyroscopeSub = Gyroscope.addListener(({ x, y, z }) => {
      this.gyroscopeBuffer.push({ x, y, z, timestamp: Date.now() });
    });
  }

  /**
   * Process sensor buffers and detect movement
   */
  private processBuffers(): void {
    const now = Date.now();
    const bufferWindow = this.currentThresholds.bufferWindow;

    // Only analyze at buffer window intervals
    if (now - this.lastAnalysisTime < bufferWindow) {
      return;
    }

    this.lastAnalysisTime = now;

    // Filter readings within buffer window
    const cutoff = now - bufferWindow;
    const recentAccel = this.accelerometerBuffer.filter((r) => r.timestamp > cutoff);
    const recentGyro = this.gyroscopeBuffer.filter((r) => r.timestamp > cutoff);

    // Clean up old readings
    this.accelerometerBuffer = recentAccel;
    this.gyroscopeBuffer = recentGyro;

    if (recentAccel.length < 3 || recentGyro.length < 3) {
      return;
    }

    // Calculate averages
    const accelAvg = this.calculateAverage(recentAccel);
    const gyroAvg = this.calculateAverage(recentGyro);

    // Analyze movement
    this.analyzeMovement(accelAvg, gyroAvg);
  }

  /**
   * Analyze sensor data for movement
   */
  private analyzeMovement(acceleration: Vector3D, rotation: Vector3D): void {
    if (!this.baseline) return;

    // Calculate deltas from baseline
    const accelDelta = {
      x: Math.abs(acceleration.x - this.baseline.accelerometer.x),
      y: Math.abs(acceleration.y - this.baseline.accelerometer.y),
      z: Math.abs(acceleration.z - this.baseline.accelerometer.z),
    };

    const rotDelta = {
      x: Math.abs(rotation.x - this.baseline.gyroscope.x),
      y: Math.abs(rotation.y - this.baseline.gyroscope.y),
      z: Math.abs(rotation.z - this.baseline.gyroscope.z),
    };

    // Calculate magnitudes
    const accelMagnitude = Math.sqrt(
      accelDelta.x ** 2 + accelDelta.y ** 2 + accelDelta.z ** 2
    );

    const rotMagnitude = Math.sqrt(
      rotDelta.x ** 2 + rotDelta.y ** 2 + rotDelta.z ** 2
    );

    // Subtract noise floor
    const adjustedAccel = Math.max(0, accelMagnitude - this.noiseFloor.acceleration);
    const adjustedRot = Math.max(0, rotMagnitude - this.noiseFloor.rotation);

    // Check thresholds
    const accelExceeded = adjustedAccel > this.currentThresholds.accelerationDelta;
    const rotExceeded = adjustedRot > this.currentThresholds.rotationDelta;

    if (accelExceeded || rotExceeded) {
      const now = Date.now();

      // Enforce cooldown period
      if (now - this.lastPenaltyTime < this.currentThresholds.cooldownPeriod) {
        return;
      }

      this.lastPenaltyTime = now;

      // Determine primary axis
      const axis = this.determinePrimaryAxis(accelDelta, rotDelta);

      // Emit motion event
      this.emit({
        type:
          accelExceeded && rotExceeded
            ? 'combined'
            : accelExceeded
              ? 'acceleration'
              : 'rotation',
        magnitude: Math.max(adjustedAccel, adjustedRot),
        axis,
        timestamp: now,
        rawData: {
          acceleration: accelDelta,
          rotation: rotDelta,
        },
      });
    }
  }

  /**
   * Stop motion detection
   */
  stopDetection(): void {
    this.isActive = false;
    this.accelerometerSub?.remove();
    this.gyroscopeSub?.remove();
    this.accelerometerSub = null;
    this.gyroscopeSub = null;
    this.accelerometerBuffer = [];
    this.gyroscopeBuffer = [];
  }

  /**
   * Check if sensors are available
   */
  async checkSensorsAvailable(): Promise<{
    accelerometer: boolean;
    gyroscope: boolean;
  }> {
    const [accel, gyro] = await Promise.all([
      Accelerometer.isAvailableAsync(),
      Gyroscope.isAvailableAsync(),
    ]);
    return { accelerometer: accel, gyroscope: gyro };
  }

  /**
   * Get current baseline
   */
  getBaseline(): MotionCalibration | null {
    return this.baseline;
  }

  /**
   * Check if detection is active
   */
  isDetecting(): boolean {
    return this.isActive;
  }

  // Helper methods

  private calculateAverage(readings: SensorReading[]): Vector3D {
    const sum = readings.reduce(
      (acc, r) => ({ x: acc.x + r.x, y: acc.y + r.y, z: acc.z + r.z }),
      { x: 0, y: 0, z: 0 }
    );
    return {
      x: sum.x / readings.length,
      y: sum.y / readings.length,
      z: sum.z / readings.length,
    };
  }

  private calculateStdDev(readings: SensorReading[], mean: Vector3D): number {
    const squaredDiffs = readings.map(
      (r) =>
        (r.x - mean.x) ** 2 + (r.y - mean.y) ** 2 + (r.z - mean.z) ** 2
    );
    const avgSquaredDiff =
      squaredDiffs.reduce((a, b) => a + b, 0) / squaredDiffs.length;
    return Math.sqrt(avgSquaredDiff);
  }

  private detectOrientation(accel: Vector3D): DeviceOrientation {
    const { x, y, z } = accel;
    const absX = Math.abs(x);
    const absY = Math.abs(y);
    const absZ = Math.abs(z);

    if (absZ > absX && absZ > absY) {
      return z > 0 ? 'face-up' : 'face-down';
    } else if (absY > absX) {
      return y > 0 ? 'portrait' : 'portrait-upside-down';
    } else {
      return x > 0 ? 'landscape-right' : 'landscape-left';
    }
  }

  private determinePrimaryAxis(
    accel: Vector3D,
    rot: Vector3D
  ): 'x' | 'y' | 'z' | 'multi' {
    const combined = {
      x: accel.x + rot.x,
      y: accel.y + rot.y,
      z: accel.z + rot.z,
    };

    const max = Math.max(combined.x, combined.y, combined.z);
    const threshold = max * 0.5;

    const exceedsCount = [combined.x, combined.y, combined.z].filter(
      (v) => v > threshold
    ).length;

    if (exceedsCount > 1) return 'multi';
    if (combined.x === max) return 'x';
    if (combined.y === max) return 'y';
    return 'z';
  }

  private createEmptyBaseline(): MotionCalibration {
    return {
      timestamp: Date.now(),
      accelerometer: { x: 0, y: 0, z: 0 },
      gyroscope: { x: 0, y: 0, z: 0 },
      orientation: 'face-up',
    };
  }
}

// Singleton instance
export const motionService = new MotionService();
