import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useColorScheme } from '@/hooks/useColorScheme';
import Colors from '@/constants/Colors';
import { SessionStatistics } from '@/types/session';

interface StatsOverviewProps {
  statistics: SessionStatistics;
}

export function StatsOverview({ statistics }: StatsOverviewProps) {
  const colorScheme = useColorScheme() ?? 'light';
  const colors = Colors[colorScheme];

  const formatTime = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    if (hours > 0) {
      return `${hours}h ${mins}m`;
    }
    return `${mins}m`;
  };

  const stats = [
    {
      label: 'Total Time',
      value: formatTime(statistics.totalFocusTime),
    },
    {
      label: 'Sessions',
      value: statistics.totalSessions.toString(),
    },
    {
      label: 'Completed',
      value: statistics.completedSessions.toString(),
    },
    {
      label: 'Streak',
      value: statistics.currentStreak.toString(),
    },
  ];

  return (
    <View style={[styles.container, { backgroundColor: colors.card }]}>
      {stats.map((stat, index) => (
        <View
          key={stat.label}
          style={[
            styles.statItem,
            index < stats.length - 1 && {
              borderRightWidth: 1,
              borderRightColor: colors.border,
            },
          ]}
        >
          <Text style={[styles.value, { color: colors.text }]}>
            {stat.value}
          </Text>
          <Text style={[styles.label, { color: colors.textSecondary }]}>
            {stat.label}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginVertical: 12,
    borderRadius: 12,
    padding: 16,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  value: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 4,
  },
  label: {
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
});
