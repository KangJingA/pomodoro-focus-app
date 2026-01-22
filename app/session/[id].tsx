import Colors from '@/constants/Colors';
import { useColorScheme } from '@/hooks/useColorScheme';
import { useSessionStore } from '@/store/useSessionStore';
import { PenaltyType, SessionId, SessionStatus } from '@/types/session';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import { Stack, useLocalSearchParams } from 'expo-router';
import React from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function SessionDetailScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const colorScheme = useColorScheme() ?? 'light';
  const colors = Colors[colorScheme];

  const { getSessionById } = useSessionStore();
  const session = getSessionById(params.id as SessionId);

  if (!session) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <Stack.Screen options={{ title: 'Session Details' }} />
        <View style={styles.errorContainer}>
          <Text style={[styles.errorText, { color: colors.text }]}>
            Session not found
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  const isCompleted = session.status === SessionStatus.COMPLETED;
  const isFailed = session.status === SessionStatus.FAILED;
  const isCancelled = session.status === SessionStatus.CANCELLED;

  const statusIcon = isCompleted
    ? 'checkmark-circle'
    : isFailed
      ? 'close-circle'
      : 'remove-circle';
  const statusColor = isCompleted
    ? colors.success
    : isFailed
      ? colors.danger
      : colors.textSecondary;
  const statusText = isCompleted
    ? 'Completed'
    : isFailed
      ? 'Failed'
      : 'Cancelled';

  const formatDuration = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    if (secs > 0) {
      return `${mins}m ${secs}s`;
    }
    return `${mins} min`;
  };

  const getPenaltyIcon = (type: PenaltyType): React.ComponentProps<typeof Ionicons>['name'] => {
    switch (type) {
      case PenaltyType.MOTION:
        return 'phone-portrait-outline';
      case PenaltyType.TOUCH:
        return 'finger-print-outline';
      case PenaltyType.APP_BACKGROUND:
        return 'exit-outline';
    }
  };

  const getPenaltyLabel = (type: PenaltyType): string => {
    switch (type) {
      case PenaltyType.MOTION:
        return 'Device moved';
      case PenaltyType.TOUCH:
        return 'Screen touched';
      case PenaltyType.APP_BACKGROUND:
        return 'Left app';
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <Stack.Screen
        options={{
          title: format(new Date(session.startTime), 'MMM d, h:mm a'),
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.text,
        }}
      />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.statusSection}>
          <Ionicons name={statusIcon} size={60} color={statusColor} />
          <Text style={[styles.statusText, { color: statusColor }]}>
            {statusText}
          </Text>
        </View>

        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <View style={styles.row}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>
              Planned Duration
            </Text>
            <Text style={[styles.value, { color: colors.text }]}>
              {formatDuration(session.plannedDuration)}
            </Text>
          </View>
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <View style={styles.row}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>
              Actual Duration
            </Text>
            <Text style={[styles.value, { color: colors.text }]}>
              {formatDuration(session.actualDuration)}
            </Text>
          </View>
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <View style={styles.row}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>
              Started At
            </Text>
            <Text style={[styles.value, { color: colors.text }]}>
              {format(new Date(session.startTime), 'h:mm:ss a')}
            </Text>
          </View>
          {session.endTime && (
            <>
              <View style={[styles.divider, { backgroundColor: colors.border }]} />
              <View style={styles.row}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>
                  Ended At
                </Text>
                <Text style={[styles.value, { color: colors.text }]}>
                  {format(new Date(session.endTime), 'h:mm:ss a')}
                </Text>
              </View>
            </>
          )}
        </View>

        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          Penalties ({session.penalties.length}/{session.maxPenalties})
        </Text>

        {session.penalties.length === 0 ? (
          <View style={[styles.card, { backgroundColor: colors.card }]}>
            <View style={styles.emptyPenalties}>
              <Ionicons
                name="shield-checkmark-outline"
                size={40}
                color={colors.success}
              />
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                No penalties - perfect focus!
              </Text>
            </View>
          </View>
        ) : (
          <View style={[styles.card, { backgroundColor: colors.card }]}>
            {session.penalties.map((penalty, index) => (
              <React.Fragment key={penalty.id}>
                {index > 0 && (
                  <View style={[styles.divider, { backgroundColor: colors.border }]} />
                )}
                <View style={styles.penaltyRow}>
                  <View style={styles.penaltyIcon}>
                    <Ionicons
                      name={getPenaltyIcon(penalty.type)}
                      size={24}
                      color={colors.danger}
                    />
                  </View>
                  <View style={styles.penaltyInfo}>
                    <Text style={[styles.penaltyLabel, { color: colors.text }]}>
                      {getPenaltyLabel(penalty.type)}
                    </Text>
                    <Text
                      style={[styles.penaltyTime, { color: colors.textSecondary }]}
                    >
                      {format(new Date(penalty.timestamp), 'h:mm:ss a')}
                    </Text>
                  </View>
                </View>
              </React.Fragment>
            ))}
          </View>
        )}

        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          Device Position
        </Text>
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <View style={styles.row}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>
              Orientation
            </Text>
            <Text style={[styles.value, { color: colors.text }]}>
              {session.calibration.orientation.replace('-', ' ')}
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  statusSection: {
    alignItems: 'center',
    marginBottom: 24,
    paddingVertical: 16,
  },
  statusText: {
    fontSize: 20,
    fontWeight: '600',
    marginTop: 8,
  },
  card: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  label: {
    fontSize: 15,
  },
  value: {
    fontSize: 15,
    fontWeight: '600',
  },
  divider: {
    height: 1,
    marginVertical: 4,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
    marginTop: 8,
  },
  emptyPenalties: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  emptyText: {
    marginTop: 12,
    fontSize: 15,
  },
  penaltyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
  penaltyIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(244, 67, 54, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  penaltyInfo: {
    flex: 1,
  },
  penaltyLabel: {
    fontSize: 15,
    fontWeight: '500',
    marginBottom: 2,
  },
  penaltyTime: {
    fontSize: 13,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    fontSize: 18,
  },
});
