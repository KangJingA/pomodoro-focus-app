import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useColorScheme } from '@/hooks/useColorScheme';
import Colors from '@/constants/Colors';

interface TimerDisplayProps {
  timeInSeconds: number;
  size?: 'small' | 'medium' | 'large';
  showLabel?: boolean;
  label?: string;
}

export function TimerDisplay({
  timeInSeconds,
  size = 'large',
  showLabel = false,
  label = 'remaining',
}: TimerDisplayProps) {
  const colorScheme = useColorScheme() ?? 'light';
  const colors = Colors[colorScheme];

  const minutes = Math.floor(timeInSeconds / 60);
  const seconds = timeInSeconds % 60;

  const formattedTime = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

  const fontSize = size === 'large' ? 72 : size === 'medium' ? 48 : 32;

  return (
    <View style={styles.container}>
      <Text
        style={[
          styles.time,
          { fontSize, color: colors.timerText },
        ]}
      >
        {formattedTime}
      </Text>
      {showLabel && (
        <Text style={[styles.label, { color: colors.textSecondary }]}>
          {label}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  time: {
    fontWeight: '200',
    fontVariant: ['tabular-nums'],
  },
  label: {
    fontSize: 16,
    marginTop: 8,
  },
});
