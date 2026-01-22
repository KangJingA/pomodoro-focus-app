import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  FocusSession,
  SessionId,
  SessionStatistics,
  SessionStatus,
  PenaltyType,
} from '../types/session';

interface SessionState {
  // Current session (ephemeral, not persisted)
  currentSession: FocusSession | null;

  // Session history (persisted)
  sessions: FocusSession[];

  // Computed statistics
  statistics: SessionStatistics;

  // Actions
  setCurrentSession: (session: FocusSession | null) => void;
  saveSession: (session: FocusSession) => void;
  deleteSession: (id: SessionId) => void;
  clearHistory: () => void;

  // Selectors
  getSessionById: (id: SessionId) => FocusSession | undefined;
  getSessionsByDate: (date: Date) => FocusSession[];
}

const calculateStatistics = (sessions: FocusSession[]): SessionStatistics => {
  const completedSessions = sessions.filter(
    (s) => s.status === SessionStatus.COMPLETED
  );
  const failedSessions = sessions.filter(
    (s) => s.status === SessionStatus.FAILED
  );

  const totalFocusTime = sessions.reduce((sum, s) => sum + s.actualDuration, 0);

  const penaltyBreakdown = sessions.reduce(
    (acc, s) => {
      s.penalties.forEach((p) => {
        acc[p.type] = (acc[p.type] || 0) + 1;
      });
      return acc;
    },
    {} as Record<PenaltyType, number>
  );

  // Initialize all penalty types to 0
  Object.values(PenaltyType).forEach((type) => {
    if (!(type in penaltyBreakdown)) {
      penaltyBreakdown[type] = 0;
    }
  });

  // Calculate streak (consecutive completed sessions by day)
  let currentStreak = 0;
  let longestStreak = 0;
  let tempStreak = 0;

  const sortedSessions = [...sessions].sort(
    (a, b) => b.startTime - a.startTime
  );

  for (const session of sortedSessions) {
    if (session.status === SessionStatus.COMPLETED) {
      tempStreak++;
      longestStreak = Math.max(longestStreak, tempStreak);
      if (currentStreak === 0 || currentStreak === tempStreak - 1) {
        currentStreak = tempStreak;
      }
    } else if (session.status === SessionStatus.FAILED) {
      tempStreak = 0;
    }
  }

  return {
    totalSessions: sessions.length,
    completedSessions: completedSessions.length,
    failedSessions: failedSessions.length,
    totalFocusTime,
    averageSessionDuration:
      sessions.length > 0 ? totalFocusTime / sessions.length : 0,
    averagePenaltiesPerSession:
      sessions.length > 0
        ? sessions.reduce((sum, s) => sum + s.penalties.length, 0) /
          sessions.length
        : 0,
    longestStreak,
    currentStreak,
    penaltyBreakdown,
  };
};

const emptyStatistics: SessionStatistics = {
  totalSessions: 0,
  completedSessions: 0,
  failedSessions: 0,
  totalFocusTime: 0,
  averageSessionDuration: 0,
  averagePenaltiesPerSession: 0,
  longestStreak: 0,
  currentStreak: 0,
  penaltyBreakdown: {
    [PenaltyType.MOTION]: 0,
    [PenaltyType.TOUCH]: 0,
    [PenaltyType.APP_BACKGROUND]: 0,
  },
};

export const useSessionStore = create<SessionState>()(
  persist(
    (set, get) => ({
      currentSession: null,
      sessions: [],
      statistics: emptyStatistics,

      setCurrentSession: (session) => set({ currentSession: session }),

      saveSession: (session) =>
        set((state) => {
          const existingIndex = state.sessions.findIndex(
            (s) => s.id === session.id
          );
          let newSessions: FocusSession[];

          if (existingIndex >= 0) {
            // Update existing
            newSessions = [...state.sessions];
            newSessions[existingIndex] = session;
          } else {
            // Add new
            newSessions = [session, ...state.sessions];
          }

          return {
            sessions: newSessions,
            statistics: calculateStatistics(newSessions),
          };
        }),

      deleteSession: (id) =>
        set((state) => {
          const newSessions = state.sessions.filter((s) => s.id !== id);
          return {
            sessions: newSessions,
            statistics: calculateStatistics(newSessions),
          };
        }),

      clearHistory: () =>
        set({
          sessions: [],
          statistics: emptyStatistics,
        }),

      getSessionById: (id) => get().sessions.find((s) => s.id === id),

      getSessionsByDate: (date) => {
        const dayStart = new Date(date);
        dayStart.setHours(0, 0, 0, 0);
        const dayEnd = new Date(date);
        dayEnd.setHours(23, 59, 59, 999);

        return get().sessions.filter(
          (s) =>
            s.startTime >= dayStart.getTime() && s.startTime <= dayEnd.getTime()
        );
      },
    }),
    {
      name: 'pomodoro-sessions',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        sessions: state.sessions,
      }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          state.statistics = calculateStatistics(state.sessions);
        }
      },
    }
  )
);
