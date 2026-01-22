import { SessionCard } from '@/components/history/SessionCard';
import { StatsOverview } from '@/components/history/StatsOverview';
import Colors from '@/constants/Colors';
import { useColorScheme } from '@/hooks/useColorScheme';
import { useSessionStore } from '@/store/useSessionStore';
import { FocusSession } from '@/types/session';
import { format, isToday, isYesterday, startOfDay } from 'date-fns';
import { useRouter } from 'expo-router';
import React from 'react';
import {
  SectionList,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

interface SectionData {
  title: string;
  data: FocusSession[];
}

export default function HistoryScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme() ?? 'light';
  const colors = Colors[colorScheme];

  const { sessions, statistics } = useSessionStore();

  // Group sessions by day
  const groupedSessions = React.useMemo(() => {
    const groups: Map<number, FocusSession[]> = new Map();

    sessions.forEach((session) => {
      const dayKey = startOfDay(new Date(session.startTime)).getTime();
      const existing = groups.get(dayKey) || [];
      groups.set(dayKey, [...existing, session]);
    });

    const sections: SectionData[] = [];
    const sortedKeys = Array.from(groups.keys()).sort((a, b) => b - a);

    sortedKeys.forEach((key) => {
      const date = new Date(key);
      let title: string;

      if (isToday(date)) {
        title = 'Today';
      } else if (isYesterday(date)) {
        title = 'Yesterday';
      } else {
        title = format(date, 'EEEE, MMM d');
      }

      sections.push({
        title,
        data: groups.get(key) || [],
      });
    });

    return sections;
  }, [sessions]);

  const handleSessionPress = (session: FocusSession) => {
    router.push({
      pathname: '/session/[id]',
      params: { id: session.id },
    });
  };

  const renderSectionHeader = ({ section }: { section: SectionData }) => (
    <Text style={[styles.sectionHeader, { color: colors.textSecondary }]}>
      {section.title}
    </Text>
  );

  const renderItem = ({ item }: { item: FocusSession }) => (
    <SessionCard session={item} onPress={() => handleSessionPress(item)} />
  );

  const renderEmpty = () => (
    <View style={styles.emptyContainer}>
      <Text style={[styles.emptyTitle, { color: colors.text }]}>
        No sessions yet
      </Text>
      <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
        Start your first focus session to see your history here
      </Text>
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <SectionList
        sections={groupedSessions}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        renderSectionHeader={renderSectionHeader}
        ListHeaderComponent={
          sessions.length > 0 ? (
            <StatsOverview statistics={statistics} />
          ) : null
        }
        ListEmptyComponent={renderEmpty}
        contentContainerStyle={
          sessions.length === 0 ? styles.emptyList : styles.list
        }
        stickySectionHeadersEnabled={false}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  list: {
    paddingBottom: 20,
  },
  emptyList: {
    flex: 1,
  },
  sectionHeader: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 20,
    marginBottom: 8,
    marginHorizontal: 16,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 22,
  },
});
