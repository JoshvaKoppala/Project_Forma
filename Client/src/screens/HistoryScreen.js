import React, { useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { colors, spacing } from '../theme';

function formatTimestamp(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';

  return date.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export default function HistoryScreen({ queries = [], onSelectQuery }) {
  const [search, setSearch] = useState('');
  const filteredQueries = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return queries;
    return queries.filter((query) => query.title.toLowerCase().includes(term));
  }, [queries, search]);

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.heading}>
        <Text style={styles.eyebrow}>YOUR ACTIVITY</Text>
        <Text style={styles.title}>Conversation history</Text>
        <Text style={styles.subtitle}>Pick up where you left off.</Text>
      </View>

      <View style={styles.searchBox}>
        <MaterialIcons name="search" size={20} color={colors.outline} />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search your questions"
          placeholderTextColor={colors.outline}
          style={styles.searchInput}
          accessibilityLabel="Search conversation history"
          returnKeyType="search"
        />
        {search.length > 0 && (
          <TouchableOpacity
            onPress={() => setSearch('')}
            accessibilityLabel="Clear search"
            accessibilityRole="button"
          >
            <MaterialIcons name="close" size={18} color={colors.outline} />
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.listHeader}>
        <Text style={styles.sectionTitle}>RECENT CONVERSATIONS</Text>
        <Text style={styles.count}>{filteredQueries.length}</Text>
      </View>

      {filteredQueries.length > 0 ? (
        <View style={styles.list}>
          {filteredQueries.map((query) => (
            <TouchableOpacity
              key={query.id}
              style={styles.queryCard}
              onPress={() => onSelectQuery?.(query.title)}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel={`Continue prompt: ${query.title}`}
            >
              <View style={styles.iconBox}>
                <MaterialIcons name="chat-bubble-outline" size={19} color={colors.primary} />
              </View>
              <View style={styles.queryContent}>
                <Text style={styles.queryTitle} numberOfLines={2}>{query.title}</Text>
                <Text style={styles.queryMeta}>
                  {query.summary}{query.createdAt ? `  ·  ${formatTimestamp(query.createdAt)}` : ''}
                </Text>
              </View>
              <MaterialIcons name="arrow-forward" size={18} color={colors.outline} />
            </TouchableOpacity>
          ))}
        </View>
      ) : (
        <View style={styles.emptyCard}>
          <View style={styles.emptyIcon}>
            <MaterialIcons name="history" size={26} color={colors.primary} />
          </View>
          <Text style={styles.emptyTitle}>
            {search ? 'No matching conversations' : 'Your history starts here'}
          </Text>
          <Text style={styles.emptyText}>
            {search
              ? 'Try another phrase or clear your search.'
              : 'Questions you ask in chat will appear here for quick access.'}
          </Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: {
    padding: spacing.gutter,
    paddingBottom: spacing.xl,
    gap: spacing.lg,
  },
  heading: { gap: spacing.xs },
  eyebrow: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
  },
  title: {
    color: colors.onSurface,
    fontSize: 25,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  subtitle: { color: colors.onSurfaceVariant, fontSize: 14 },
  searchBox: {
    minHeight: 48,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
  },
  searchInput: {
    flex: 1,
    color: colors.onSurface,
    fontSize: 14,
    paddingVertical: 10,
  },
  listHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    color: colors.onSurface,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.7,
  },
  count: {
    color: colors.onSurfaceVariant,
    fontSize: 12,
    fontWeight: '600',
  },
  list: { gap: spacing.sm },
  queryCard: {
    minHeight: 76,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: 14,
    backgroundColor: colors.surfaceContainerLowest,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 1,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceContainerLow,
  },
  queryContent: { flex: 1, gap: 5 },
  queryTitle: { color: colors.onSurface, fontSize: 14, fontWeight: '600' },
  queryMeta: { color: colors.outline, fontSize: 11 },
  emptyCard: {
    padding: spacing.xl,
    alignItems: 'center',
    borderRadius: 16,
    backgroundColor: colors.surfaceContainerLowest,
    gap: spacing.sm,
  },
  emptyIcon: {
    width: 52,
    height: 52,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceContainerLow,
  },
  emptyTitle: { color: colors.onSurface, fontSize: 16, fontWeight: '700' },
  emptyText: {
    color: colors.onSurfaceVariant,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
});
