import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useColorScheme } from '@/hooks/useColorScheme';
import Colors from '@/constants/Colors';

interface PenaltyIndicatorProps {
  current: number;
  max: number;
  size?: 'small' | 'medium' | 'large';
}

export function PenaltyIndicator({
  current,
  max,
  size = 'medium',
}: PenaltyIndicatorProps) {
  const colorScheme = useColorScheme() ?? 'light';
  const colors = Colors[colorScheme];

  const dotSize = size === 'large' ? 16 : size === 'medium' ? 12 : 8;
  const gap = size === 'large' ? 12 : size === 'medium' ? 8 : 6;

  return (
    <View style={[styles.container, { gap }]}>
      {Array.from({ length: max }).map((_, index) => (
        <View
          key={index}
          style={[
            styles.dot,
            {
              width: dotSize,
              height: dotSize,
              borderRadius: dotSize / 2,
              backgroundColor:
                index < current ? colors.penaltyActive : colors.penaltyInactive,
            },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {},
});
