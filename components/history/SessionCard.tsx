import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { format } from 'date-fns';
import { useColorScheme } from '@/hooks/useColorScheme';
import Colors from '@/constants/Colors';
import { FocusSession, SessionStatus } from '@/types/session';
import { Ionicons } from '@expo/vector-icons';

interface SessionCardProps {
  session: FocusSession;
  onPress?: () => void;
}

export function SessionCard({ session, onPress }: SessionCardProps) {
  const colorScheme = useColorScheme() ?? 'light';
  const colors = Colors[colorScheme];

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

  const durationMinutes = Math.floor(session.actualDuration / 60);
  const durationSeconds = session.actualDuration % 60;
  const durationText =
    durationSeconds > 0
      ? `${durationMinutes}m ${durationSeconds}s`
      : `${durationMinutes} min`;

  const timeText = format(new Date(session.startTime), 'h:mm a');

  return (
    <TouchableOpacity
      style={[styles.container, { backgroundColor: colors.card }]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={styles.iconContainer}>
        <Ionicons name={statusIcon} size={28} color={statusColor} />
      </View>
      <View style={styles.content}>
        <View style={styles.topRow}>
          <Text style={[styles.duration, { color: colors.text }]}>
            {durationText}
          </Text>
          <Text style={[styles.penalties, { color: colors.textSecondary }]}>
            {session.penalties.length} {session.penalties.length === 1 ? 'penalty' : 'penalties'}
          </Text>
        </View>
        <View style={styles.bottomRow}>
          <Text style={[styles.time, { color: colors.textSecondary }]}>
            {timeText}
          </Text>
          {isFailed && (
            <Text style={[styles.status, { color: colors.danger }]}>
              Failed
            </Text>
          )}
          {isCancelled && (
            <Text style={[styles.status, { color: colors.textSecondary }]}>
              Cancelled
            </Text>
          )}
        </View>
      </View>
      <Ionicons
        name="chevron-forward"
        size={20}
        color={colors.textSecondary}
      />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    marginHorizontal: 16,
    marginVertical: 6,
  },
  iconContainer: {
    marginRight: 12,
  },
  content: {
    flex: 1,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  duration: {
    fontSize: 17,
    fontWeight: '600',
  },
  penalties: {
    fontSize: 14,
  },
  time: {
    fontSize: 14,
  },
  status: {
    fontSize: 14,
    fontWeight: '500',
  },
});
