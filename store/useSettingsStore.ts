import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SensitivityLevel, UserSettings } from '../types/session';

interface SettingsState extends UserSettings {
  // Actions
  setDefaultDuration: (duration: number) => void;
  setMotionSensitivity: (sensitivity: SensitivityLevel) => void;
  setTouchDetectionEnabled: (enabled: boolean) => void;
  setHapticFeedbackEnabled: (enabled: boolean) => void;
  setSoundEnabled: (enabled: boolean) => void;
  setDisplayName: (name: string) => void;
  resetToDefaults: () => void;
}

const defaultSettings: UserSettings = {
  defaultDuration: 25 * 60, // 25 minutes
  motionSensitivity: 'medium',
  touchDetectionEnabled: true,
  hapticFeedbackEnabled: true,
  soundEnabled: true,
  displayName: undefined,
  avatarUrl: undefined,
};

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      ...defaultSettings,

      setDefaultDuration: (duration) => set({ defaultDuration: duration }),

      setMotionSensitivity: (sensitivity) =>
        set({ motionSensitivity: sensitivity }),

      setTouchDetectionEnabled: (enabled) =>
        set({ touchDetectionEnabled: enabled }),

      setHapticFeedbackEnabled: (enabled) =>
        set({ hapticFeedbackEnabled: enabled }),

      setSoundEnabled: (enabled) => set({ soundEnabled: enabled }),

      setDisplayName: (name) => set({ displayName: name }),

      resetToDefaults: () => set(defaultSettings),
    }),
    {
      name: 'pomodoro-settings',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
