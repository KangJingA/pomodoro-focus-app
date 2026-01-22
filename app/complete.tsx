import Colors from '@/constants/Colors';
import { useColorScheme } from '@/hooks/useColorScheme';
import { useSessionStore } from '@/store/useSessionStore';
import { PenaltyType, SessionId, SessionStatus } from '@/types/session';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function CompleteScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ sessionId: string }>();
  const colorScheme = useColorScheme() ?? 'light';
  const colors = Colors[colorScheme];

  const { getSessionById } = useSessionStore();
  const session = getSessionById(params.sessionId as SessionId);

  if (!session) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <Text style={[styles.errorText, { color: colors.text }]}>
          Session not found
        </Text>
        <TouchableOpacity
          style={[styles.button, { backgroundColor: colors.primary }]}
          onPress={() => router.replace('/')}
        >
          <Text style={styles.buttonText}>Go Home</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  const isCompleted = session.status === SessionStatus.COMPLETED;
  const isFailed = session.status === SessionStatus.FAILED;
  const isCancelled = session.status === SessionStatus.CANCELLED;

  const statusIcon = isCompleted ? 'checkmark-circle' : 'close-circle';
  const statusColor = isCompleted ? colors.success : colors.danger;
  const statusTitle = isCompleted ? 'Session Complete!' : 'Session Failed';
  const statusSubtitle = isCompleted
    ? 'Great job staying focused!' : isCancelled
    ? 'You gave up too early'
    : 'You reached the maximum number of penalties';

  const formatDuration = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    if (secs > 0) {
      return `${mins}m ${secs}s`;
    }
    return `${mins} minutes`;
  };

  // Count penalties by type
  const motionPenalties = session.penalties.filter(
    (p) => p.type === PenaltyType.MOTION
  ).length;
  const touchPenalties = session.penalties.filter(
    (p) => p.type === PenaltyType.TOUCH
  ).length;
  const backgroundPenalties = session.penalties.filter(
    (p) => p.type === PenaltyType.APP_BACKGROUND
  ).length;

  const handleStartAnother = () => {
    router.replace({
      pathname: '/focus',
      params: { duration: session.plannedDuration },
    });
  };

  const handleGoHome = () => {
    router.replace('/(tabs)');
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.content}>
        <View style={styles.statusSection}>
          <Ionicons name={statusIcon} size={80} color={statusColor} />
          <Text style={[styles.statusTitle, { color: colors.text }]}>
            {statusTitle}
          </Text>
          <Text style={[styles.statusSubtitle, { color: colors.textSecondary }]}>
            {statusSubtitle}
          </Text>
        </View>

        <View style={[styles.statsCard, { backgroundColor: colors.card }]}>
          <View style={styles.statRow}>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
              Duration
            </Text>
            <Text style={[styles.statValue, { color: colors.text }]}>
              {formatDuration(session.actualDuration)}
            </Text>
          </View>
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <View style={styles.statRow}>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
              Total Penalties
            </Text>
            <Text style={[styles.statValue, { color: colors.text }]}>
              {isCancelled ? "-" : session.penalties.length} / {session.maxPenalties}
            </Text>
          </View>
          {session.penalties.length > 0 && (
            <>
              <View style={[styles.divider, { backgroundColor: colors.border }]} />
              <View style={styles.penaltyBreakdown}>
                <Text style={[styles.breakdownTitle, { color: colors.textSecondary }]}>
                  Penalty Breakdown
                </Text>
                {motionPenalties > 0 && (
                  <View style={styles.breakdownRow}>
                    <Ionicons
                      name="phone-portrait-outline"
                      size={16}
                      color={colors.textSecondary}
                    />
                    <Text style={[styles.breakdownText, { color: colors.text }]}>
                      Motion: {motionPenalties}
                    </Text>
                  </View>
                )}
                {touchPenalties > 0 && (
                  <View style={styles.breakdownRow}>
                    <Ionicons
                      name="finger-print-outline"
                      size={16}
                      color={colors.textSecondary}
                    />
                    <Text style={[styles.breakdownText, { color: colors.text }]}>
                      Touch: {touchPenalties}
                    </Text>
                  </View>
                )}
                {backgroundPenalties > 0 && (
                  <View style={styles.breakdownRow}>
                    <Ionicons
                      name="exit-outline"
                      size={16}
                      color={colors.textSecondary}
                    />
                    <Text style={[styles.breakdownText, { color: colors.text }]}>
                      Left App: {backgroundPenalties}
                    </Text>
                  </View>
                )}
              </View>
            </>
          )}
        </View>

        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={[styles.button, { backgroundColor: colors.primary }]}
            onPress={handleStartAnother}
            activeOpacity={0.8}
          >
            <Text style={styles.buttonText}>Start Another</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.secondaryButton, { borderColor: colors.border }]}
            onPress={handleGoHome}
            activeOpacity={0.7}
          >
            <Text style={[styles.secondaryButtonText, { color: colors.text }]}>
              Go Home
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 40,
  },
  statusSection: {
    alignItems: 'center',
    marginBottom: 40,
  },
  statusTitle: {
    fontSize: 28,
    fontWeight: '700',
    marginTop: 16,
    marginBottom: 8,
  },
  statusSubtitle: {
    fontSize: 16,
    textAlign: 'center',
  },
  statsCard: {
    borderRadius: 16,
    padding: 20,
    marginBottom: 32,
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  statLabel: {
    fontSize: 16,
  },
  statValue: {
    fontSize: 18,
    fontWeight: '600',
  },
  divider: {
    height: 1,
    marginVertical: 8,
  },
  penaltyBreakdown: {
    paddingTop: 8,
  },
  breakdownTitle: {
    fontSize: 14,
    marginBottom: 12,
    fontWeight: '500',
  },
  breakdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  breakdownText: {
    fontSize: 15,
  },
  buttonContainer: {
    gap: 12,
  },
  button: {
    paddingVertical: 16,
    borderRadius: 28,
    alignItems: 'center',
  },
  buttonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  secondaryButton: {
    paddingVertical: 16,
    borderRadius: 28,
    alignItems: 'center',
    borderWidth: 1,
  },
  secondaryButtonText: {
    fontSize: 18,
    fontWeight: '600',
  },
  errorText: {
    fontSize: 18,
    marginBottom: 24,
  },
});
