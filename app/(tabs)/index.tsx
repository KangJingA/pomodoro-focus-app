import { DurationPicker } from '@/components/timer/DurationPicker';
import { TimerDisplay } from '@/components/timer/TimerDisplay';
import Colors from '@/constants/Colors';
import { useColorScheme } from '@/hooks/useColorScheme';
import { useSessionStore } from '@/store/useSessionStore';
import { useSettingsStore } from '@/store/useSettingsStore';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function HomeScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme() ?? 'light';
  const colors = Colors[colorScheme];

  const { defaultDuration, setDefaultDuration } = useSettingsStore();
  const { statistics } = useSessionStore();
  const [selectedDuration, setSelectedDuration] = useState(defaultDuration);

  const handleDurationChange = (duration: number) => {
    setSelectedDuration(duration);
    setDefaultDuration(duration);
  };

  const handleStartFocus = () => {
    router.push({
      pathname: '/focus',
      params: { duration: selectedDuration },
    });
  };

  const formatTotalTime = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    if (hours > 0) {
      return `${hours}h ${mins}m`;
    }
    return `${mins}m`;
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.content}>
        <View style={styles.timerSection}>
          <TimerDisplay timeInSeconds={selectedDuration} size="large" />
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Focus Duration
          </Text>
        </View>

        <View style={styles.pickerSection}>
          <DurationPicker
            selectedDuration={selectedDuration}
            onDurationChange={handleDurationChange}
          />
        </View>

        <TouchableOpacity
          style={[styles.startButton, { backgroundColor: colors.primary }]}
          onPress={handleStartFocus}
          activeOpacity={0.8}
        >
          <Text style={styles.startButtonText}>Start Focus</Text>
        </TouchableOpacity>

        {statistics.totalFocusTime > 0 && (
          <View style={styles.statsPreview}>
            <Text style={[styles.statsText, { color: colors.textSecondary }]}>
              Today: {formatTotalTime(statistics.totalFocusTime)} focused
            </Text>
          </View>
        )}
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
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  timerSection: {
    alignItems: 'center',
    marginBottom: 40,
  },
  subtitle: {
    fontSize: 16,
    marginTop: 12,
  },
  pickerSection: {
    width: '100%',
    marginBottom: 40,
  },
  startButton: {
    paddingVertical: 16,
    paddingHorizontal: 48,
    borderRadius: 32,
    minWidth: 200,
    alignItems: 'center',
  },
  startButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  statsPreview: {
    marginTop: 32,
  },
  statsText: {
    fontSize: 14,
  },
});
