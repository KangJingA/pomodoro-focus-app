import { PenaltyIndicator } from '@/components/focus/PenaltyIndicator';
import { TimerDisplay } from '@/components/timer/TimerDisplay';
import Colors from '@/constants/Colors';
import { useColorScheme } from '@/hooks/useColorScheme';
import { useFocusSession } from '@/hooks/useFocusSession';
import { SessionStatus } from '@/types/session';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useRef } from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function FocusScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ duration: string }>();
  const duration = parseInt(params.duration || '1500', 10);
  const hasStartedRef = useRef(false);

  const colorScheme = useColorScheme() ?? 'light';
  const colors = Colors[colorScheme];

  const {
    phase,
    countdown,
    timeRemaining,
    penaltyCount,
    maxPenalties,
    panHandlers,
    startSession,
    cancelSession,
    session,
  } = useFocusSession({
    duration,
    maxPenalties: 5,
    onSessionEnd: (endedSession) => {
      router.replace({
        pathname: '/complete',
        params: { sessionId: endedSession.id },
      });
    },
  });

  // Start session when screen loads (only once)
  useEffect(() => {
    if (!hasStartedRef.current) {
      hasStartedRef.current = true;
      startSession();
    }
  }, []);

  const handleGiveUp = () => {
    cancelSession();
  };

  const renderPhaseContent = () => {
    switch (phase) {
      case 'calibrating':
        return (
          <View style={styles.phaseContainer}>
            <Text style={[styles.phaseTitle, { color: colors.text }]}>
              Calibrating...
            </Text>
            <Text style={[styles.phaseSubtitle, { color: colors.textSecondary }]}>
              Place your phone on a flat surface
            </Text>
          </View>
        );

      case 'countdown':
        return (
          <View style={styles.phaseContainer}>
            <Text style={[styles.countdownNumber, { color: colors.primary }]}>
              {countdown}
            </Text>
            <Text style={[styles.phaseSubtitle, { color: colors.textSecondary }]}>
              Get ready...
            </Text>
          </View>
        );

      case 'active':
        return (
          <View style={styles.activeContainer} {...panHandlers}>
            <View style={styles.timerSection}>
              <TimerDisplay
                timeInSeconds={timeRemaining}
                size="large"
                showLabel
                label="remaining"
              />
            </View>

            <View style={styles.penaltySection}>
              <PenaltyIndicator
                current={penaltyCount}
                max={maxPenalties}
                size="large"
              />
              <Text style={[styles.penaltyText, { color: colors.textSecondary }]}>
                {penaltyCount} of {maxPenalties} penalties
              </Text>
            </View>

            <Text style={[styles.instruction, { color: colors.textSecondary }]}>
              Keep your phone still and don't touch the screen
            </Text>

            <TouchableOpacity
              style={[styles.giveUpButton, { borderColor: colors.danger }]}
              onPress={handleGiveUp}
              activeOpacity={0.7}
            >
              <Text style={[styles.giveUpText, { color: colors.danger }]}>
                Give Up
              </Text>
            </TouchableOpacity>
          </View>
        );

      case 'ended':
        return (
          <View style={styles.phaseContainer}>
            <Text style={[styles.phaseTitle, { color: colors.text }]}>
              {session?.status === SessionStatus.COMPLETED
                ? 'Session Complete!'
                : session?.status === SessionStatus.FAILED
                  ? 'Session Failed'
                  : 'Session Ended'}
            </Text>
          </View>
        );

      default:
        return (
          <View style={styles.phaseContainer}>
            <Text style={[styles.phaseTitle, { color: colors.text }]}>
              Starting...
            </Text>
          </View>
        );
    }
  };

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      {renderPhaseContent()}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  phaseContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  phaseTitle: {
    fontSize: 28,
    fontWeight: '600',
    marginBottom: 12,
    textAlign: 'center',
  },
  phaseSubtitle: {
    fontSize: 18,
    textAlign: 'center',
  },
  countdownNumber: {
    fontSize: 120,
    fontWeight: '200',
  },
  activeContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  timerSection: {
    marginBottom: 48,
  },
  penaltySection: {
    alignItems: 'center',
    marginBottom: 32,
  },
  penaltyText: {
    marginTop: 12,
    fontSize: 14,
  },
  instruction: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 48,
    lineHeight: 24,
  },
  giveUpButton: {
    paddingVertical: 12,
    paddingHorizontal: 32,
    borderRadius: 24,
    borderWidth: 2,
  },
  giveUpText: {
    fontSize: 16,
    fontWeight: '600',
  },
});
