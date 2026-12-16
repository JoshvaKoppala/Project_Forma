import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { colors, spacing } from '../theme';

const WEEKDAY_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

function getTodayLabel() {
  const date = new Date();
  const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${weekdays[date.getDay()]}, ${months[date.getMonth()]} ${date.getDate()}`;
}

function getWeekDates() {
  const today = new Date();
  const sunday = new Date(today);
  sunday.setDate(today.getDate() - today.getDay());
  return WEEKDAY_LABELS.map((label, index) => {
    const date = new Date(sunday);
    date.setDate(sunday.getDate() + index);
    return { label, date: date.getDate(), isToday: date.toDateString() === today.toDateString() };
  });
}

function SectionHeading({ title, action, onActionPress }) {
  return (
    <View style={styles.sectionHeading}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {action ? (
        <TouchableOpacity onPress={onActionPress} accessibilityRole="button">
          <Text style={styles.sectionAction}>{action}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

export default function WorkoutDashboardScreen({ userName, onStartWorkout, onOpenAI }) {
  const weekDates = getWeekDates();

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.greeting}>
        <Text style={styles.dateLabel}>{getTodayLabel().toUpperCase()}</Text>
        <Text style={styles.title}>Ready to move, {userName}?</Text>
        <Text style={styles.subtitle}>Build a routine that works for you, one day at a time.</Text>
      </View>

      <View style={styles.todayCard}>
        <View style={styles.todayCardTop}>
          <View style={styles.todayIcon}>
            <MaterialIcons name="fitness-center" size={20} color={colors.primary} />
          </View>
          <Text style={styles.todayEyebrow}>TODAY</Text>
        </View>
        <Text style={styles.todayTitle}>Your day, your pace</Text>
        <Text style={styles.todayText}>Start a workout or plan a day to recover. Your activity will show here.</Text>
        <TouchableOpacity
          style={styles.startButton}
          onPress={onStartWorkout}
          activeOpacity={0.85}
          accessibilityRole="button"
        >
          <MaterialIcons name="play-arrow" size={20} color={colors.onPrimary} />
          <Text style={styles.startButtonText}>Start workout</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <SectionHeading title="Your week" />
        <View style={styles.weekCard}>
          <View style={styles.weekRow}>
            {weekDates.map((day, index) => (
              <View key={`${day.label}-${index}`} style={styles.dayColumn}>
                <Text style={styles.weekday}>{day.label}</Text>
                <View style={[styles.dayCircle, day.isToday && styles.dayCircleToday]}>
                  <Text style={[styles.dayNumber, day.isToday && styles.dayNumberToday]}>
                    {day.date}
                  </Text>
                </View>
                <View style={[styles.dayMarker, day.isToday && styles.dayMarkerToday]} />
              </View>
            ))}
          </View>
          <Text style={styles.weekHint}>Your workouts and planned rest days will appear here.</Text>
        </View>
      </View>

      <View style={styles.section}>
        <SectionHeading title="At a glance" />
        <View style={styles.summaryRow}>
          <View style={styles.summaryCard}>
            <View style={styles.summaryIcon}>
              <MaterialIcons name="show-chart" size={19} color={colors.primary} />
            </View>
            <Text style={styles.summaryLabel}>THIS WEEK</Text>
            <Text style={styles.summaryValue}>No workouts yet</Text>
            <Text style={styles.summaryHint}>Your progress starts with your first session.</Text>
          </View>
          <View style={styles.summaryCard}>
            <View style={styles.summaryIcon}>
              <MaterialIcons name="monitor-weight" size={19} color={colors.tertiary} />
            </View>
            <Text style={styles.summaryLabel}>BODY WEIGHT</Text>
            <Text style={styles.summaryValue}>No check-ins yet</Text>
            <Text style={styles.summaryHint}>Weight tracking in kilograms.</Text>
          </View>
        </View>
      </View>

      <View style={styles.section}>
        <SectionHeading title="Recent workouts" />
        <View style={styles.emptyCard}>
          <View style={styles.emptyIcon}>
            <MaterialIcons name="event-note" size={22} color={colors.primary} />
          </View>
          <View style={styles.emptyCopy}>
            <Text style={styles.emptyTitle}>Your sessions will live here</Text>
            <Text style={styles.emptyText}>Log a workout to start building your history.</Text>
          </View>
          <MaterialIcons name="chevron-right" size={22} color={colors.outline} />
        </View>
      </View>

      <TouchableOpacity
        style={styles.aiLink}
        onPress={onOpenAI}
        activeOpacity={0.8}
        accessibilityRole="button"
      >
        <MaterialIcons name="auto-awesome" size={18} color={colors.primary} />
        <Text style={styles.aiLinkText}>Need a hand? Ask Forma AI</Text>
        <MaterialIcons name="arrow-forward" size={17} color={colors.primary} />
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { padding: spacing.gutter, paddingBottom: spacing.xl, gap: spacing.lg },
  greeting: { gap: spacing.xs, paddingTop: spacing.xs },
  dateLabel: { color: colors.primary, fontSize: 11, fontWeight: '700', letterSpacing: 0.9 },
  title: { color: colors.onSurface, fontSize: 25, fontWeight: '800', letterSpacing: -0.5 },
  subtitle: { color: colors.onSurfaceVariant, fontSize: 13, lineHeight: 19 },
  todayCard: {
    padding: spacing.lg,
    gap: spacing.sm,
    borderRadius: 18,
    backgroundColor: colors.surfaceContainerLowest,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 14,
    elevation: 2,
  },
  todayCardTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  todayIcon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceContainerLow,
  },
  todayEyebrow: { color: colors.primary, fontSize: 11, fontWeight: '700', letterSpacing: 0.8 },
  todayTitle: { marginTop: spacing.xs, color: colors.onSurface, fontSize: 20, fontWeight: '800' },
  todayText: { color: colors.onSurfaceVariant, fontSize: 13, lineHeight: 19 },
  startButton: {
    minHeight: 48,
    marginTop: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    borderRadius: 12,
    backgroundColor: colors.primary,
  },
  startButtonText: { color: colors.onPrimary, fontSize: 14, fontWeight: '700' },
  section: { gap: spacing.sm },
  sectionHeading: { minHeight: 22, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { color: colors.onSurface, fontSize: 13, fontWeight: '700', letterSpacing: 0.5 },
  sectionAction: { color: colors.primary, fontSize: 12, fontWeight: '600' },
  weekCard: {
    padding: spacing.md,
    gap: spacing.md,
    borderRadius: 16,
    backgroundColor: colors.surfaceContainerLowest,
  },
  weekRow: { flexDirection: 'row', justifyContent: 'space-between' },
  dayColumn: { alignItems: 'center', gap: spacing.xs },
  weekday: { color: colors.outline, fontSize: 10, fontWeight: '600' },
  dayCircle: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  dayCircleToday: { backgroundColor: colors.surfaceContainer },
  dayNumber: { color: colors.onSurfaceVariant, fontSize: 12, fontWeight: '600' },
  dayNumberToday: { color: colors.primary, fontWeight: '800' },
  dayMarker: { width: 5, height: 5, borderRadius: 3, backgroundColor: colors.outlineVariant },
  dayMarkerToday: { backgroundColor: colors.primary },
  weekHint: { color: colors.outline, fontSize: 11, textAlign: 'center' },
  summaryRow: { flexDirection: 'row', gap: spacing.sm },
  summaryCard: {
    flex: 1,
    minHeight: 154,
    padding: spacing.md,
    gap: spacing.xs,
    borderRadius: 15,
    backgroundColor: colors.surfaceContainerLowest,
  },
  summaryIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceContainerLow,
  },
  summaryLabel: { marginTop: spacing.xs, color: colors.outline, fontSize: 9, fontWeight: '700', letterSpacing: 0.6 },
  summaryValue: { color: colors.onSurface, fontSize: 13, fontWeight: '700' },
  summaryHint: { color: colors.onSurfaceVariant, fontSize: 10, lineHeight: 15 },
  emptyCard: {
    minHeight: 82,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: 15,
    backgroundColor: colors.surfaceContainerLowest,
  },
  emptyIcon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceContainerLow,
  },
  emptyCopy: { flex: 1, gap: 4 },
  emptyTitle: { color: colors.onSurface, fontSize: 13, fontWeight: '700' },
  emptyText: { color: colors.onSurfaceVariant, fontSize: 11, lineHeight: 16 },
  aiLink: {
    minHeight: 46,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: 13,
    backgroundColor: colors.surfaceContainerLow,
  },
  aiLinkText: { flex: 1, color: colors.primary, fontSize: 12, fontWeight: '700' },
});
