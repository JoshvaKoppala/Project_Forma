import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { colors, spacing } from '../theme';
import { fetchExercises } from '../services/exerciseService';

function ExerciseImage({ uri, style, iconSize = 26 }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [uri]);

  if (!uri || failed) {
    return (
      <View style={[styles.imageFallback, style]}>
        <MaterialIcons name="fitness-center" size={iconSize} color={colors.primary} />
      </View>
    );
  }

  return (
    <Image
      source={{ uri }}
      style={style}
      contentFit="contain"
      autoplay
      cachePolicy="none"
      onError={() => setFailed(true)}
    />
  );
}

function formatLabels(values) {
  return Array.isArray(values) && values.length > 0
    ? values.map((value) => value.replace(/\b\w/g, (letter) => letter.toUpperCase())).join(' · ')
    : '';
}

function ExerciseCard({ exercise, onPress }) {
  const metadata = [
    formatLabels(exercise.targetMuscles),
    formatLabels(exercise.equipments),
  ].filter(Boolean);

  return (
    <TouchableOpacity
      style={styles.exerciseCard}
      onPress={onPress}
      activeOpacity={0.82}
      accessibilityRole="button"
      accessibilityLabel={`View ${exercise.name}`}
    >
      <ExerciseImage uri={exercise.gifUrl} style={styles.cardImage} iconSize={24} />
      <View style={styles.cardCopy}>
        <Text style={styles.exerciseName} numberOfLines={2}>{exercise.name}</Text>
        {exercise.bodyParts?.length > 0 ? (
          <Text style={styles.bodyPart}>{formatLabels(exercise.bodyParts)}</Text>
        ) : null}
        {metadata.map((line, index) => (
          <Text key={`${exercise.exerciseId}-${index}`} style={styles.exerciseMetadata} numberOfLines={1}>
            {line}
          </Text>
        ))}
      </View>
      <MaterialIcons name="chevron-right" size={22} color={colors.outline} />
    </TouchableOpacity>
  );
}

function ExerciseDetails({ exercise, onClose }) {
  return (
    <Modal
      visible={Boolean(exercise)}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.modalBackdrop}>
        <View style={styles.detailSheet}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalEyebrow}>EXERCISE DETAILS</Text>
            <TouchableOpacity
              onPress={onClose}
              style={styles.closeButton}
              accessibilityRole="button"
              accessibilityLabel="Close exercise details"
            >
              <MaterialIcons name="close" size={21} color={colors.onSurface} />
            </TouchableOpacity>
          </View>
          {exercise ? (
            <ScrollView showsVerticalScrollIndicator={false}>
              <ExerciseImage uri={exercise.gifUrl} style={styles.detailImage} iconSize={38} />
              <Text style={styles.detailTitle}>{exercise.name}</Text>
              <Text style={styles.detailMeta}>
                {[formatLabels(exercise.bodyParts), formatLabels(exercise.equipments)]
                  .filter(Boolean)
                  .join('  ·  ')}
              </Text>
              {exercise.targetMuscles?.length > 0 ? (
                <View style={styles.detailSection}>
                  <Text style={styles.detailSectionTitle}>TARGET MUSCLES</Text>
                  <Text style={styles.detailText}>{formatLabels(exercise.targetMuscles)}</Text>
                </View>
              ) : null}
              {exercise.instructions?.length > 0 ? (
                <View style={styles.detailSection}>
                  <Text style={styles.detailSectionTitle}>HOW TO DO IT</Text>
                  {exercise.instructions.map((instruction, index) => (
                    <View key={`${exercise.exerciseId}-step-${index}`} style={styles.instructionRow}>
                      <Text style={styles.stepNumber}>{index + 1}</Text>
                      <Text style={styles.detailText}>{instruction.replace(/^Step:\s*\d+\s*/i, '')}</Text>
                    </View>
                  ))}
                </View>
              ) : null}
            </ScrollView>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

export default function ExerciseLibraryScreen() {
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [exercises, setExercises] = useState([]);
  const [meta, setMeta] = useState(null);
  const [selectedExercise, setSelectedExercise] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [loadMoreError, setLoadMoreError] = useState('');
  const [retryCount, setRetryCount] = useState(0);
  const requestId = useRef(0);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    const activeRequestId = ++requestId.current;
    setExercises([]);
    setMeta(null);
    setError('');
    setLoadMoreError('');
    setIsLoading(true);
    setIsLoadingMore(false);

    fetchExercises({ search: debouncedSearch })
      .then(({ exercises: results, meta: pageMeta }) => {
        if (activeRequestId !== requestId.current) return;
        setExercises(results);
        setMeta(pageMeta);
      })
      .catch((requestError) => {
        if (activeRequestId !== requestId.current) return;
        setError(requestError instanceof Error ? requestError.message : 'Unable to load exercises.');
      })
      .finally(() => {
        if (activeRequestId === requestId.current) setIsLoading(false);
      });

    return () => {
      requestId.current += 1;
    };
  }, [debouncedSearch, retryCount]);

  const handleLoadMore = async () => {
    if (isLoadingMore || !meta?.hasNextPage || !meta.nextCursor) return;

    const activeRequestId = requestId.current;
    setIsLoadingMore(true);
    setLoadMoreError('');
    try {
      const { exercises: results, meta: pageMeta } = await fetchExercises({
        search: debouncedSearch,
        cursor: meta.nextCursor,
      });
      if (activeRequestId !== requestId.current) return;
      setExercises((current) => {
        const existingIds = new Set(current.map((item) => item.exerciseId));
        return [...current, ...results.filter((item) => !existingIds.has(item.exerciseId))];
      });
      setMeta(pageMeta);
    } catch (requestError) {
      if (activeRequestId === requestId.current) {
        setLoadMoreError(
          requestError instanceof Error ? requestError.message : 'Unable to load more exercises.',
        );
      }
    } finally {
      if (activeRequestId === requestId.current) setIsLoadingMore(false);
    }
  };

  const renderEmptyState = () => {
    if (isLoading) {
      return (
        <View style={styles.stateCard}>
          <ActivityIndicator size="small" color={colors.primary} />
          <Text style={styles.stateText}>Loading exercises…</Text>
        </View>
      );
    }
    if (error) {
      return (
        <View style={styles.stateCard}>
          <MaterialIcons name="cloud-off" size={27} color={colors.error} />
          <Text style={styles.stateTitle}>Couldn’t load the library</Text>
          <Text style={styles.stateText}>{error}</Text>
          <TouchableOpacity
            style={styles.retryButton}
            onPress={() => setRetryCount((count) => count + 1)}
            accessibilityRole="button"
          >
            <Text style={styles.retryButtonText}>Try again</Text>
          </TouchableOpacity>
        </View>
      );
    }
    return (
      <View style={styles.stateCard}>
        <MaterialIcons name="search-off" size={27} color={colors.primary} />
        <Text style={styles.stateTitle}>No exercises found</Text>
        <Text style={styles.stateText}>Try a different exercise name.</Text>
      </View>
    );
  };

  const listHeader = (
    <View style={styles.header}>
      <View style={styles.heading}>
        <Text style={styles.eyebrow}>YOUR TRAINING</Text>
        <Text style={styles.title}>Exercise library</Text>
        <Text style={styles.subtitle}>Find a movement and learn how to do it.</Text>
      </View>
      <View style={styles.searchBox}>
        <MaterialIcons name="search" size={20} color={colors.outline} />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search exercises"
          placeholderTextColor={colors.outline}
          style={styles.searchInput}
          accessibilityLabel="Search exercises"
          returnKeyType="search"
          autoCapitalize="none"
        />
        {search.length > 0 ? (
          <TouchableOpacity
            onPress={() => setSearch('')}
            accessibilityRole="button"
            accessibilityLabel="Clear exercise search"
          >
            <MaterialIcons name="close" size={18} color={colors.outline} />
          </TouchableOpacity>
        ) : null}
      </View>
      <View style={styles.resultsHeading}>
        <Text style={styles.resultsLabel}>EXERCISES</Text>
        {meta ? <Text style={styles.resultCount}>{meta.total.toLocaleString()}</Text> : null}
      </View>
    </View>
  );

  const listFooter = (
    <View style={styles.footer}>
      {loadMoreError ? (
        <Text style={styles.loadMoreError}>{loadMoreError}</Text>
      ) : null}
      {isLoadingMore ? (
        <ActivityIndicator size="small" color={colors.primary} />
      ) : meta?.hasNextPage ? (
        <TouchableOpacity
          style={styles.loadMoreButton}
          onPress={handleLoadMore}
          accessibilityRole="button"
        >
          <Text style={styles.loadMoreText}>{loadMoreError ? 'Try loading more' : 'Load more'}</Text>
          <MaterialIcons name="expand-more" size={18} color={colors.primary} />
        </TouchableOpacity>
      ) : null}
      <Text style={styles.attribution}>Exercise content and media provided by ExerciseDB.</Text>
    </View>
  );

  return (
    <>
      <FlatList
        style={styles.screen}
        data={exercises}
        keyExtractor={(item) => item.exerciseId}
        renderItem={({ item }) => (
          <ExerciseCard exercise={item} onPress={() => setSelectedExercise(item)} />
        )}
        ListHeaderComponent={listHeader}
        ListEmptyComponent={renderEmptyState}
        ListFooterComponent={listFooter}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      />
      <ExerciseDetails
        exercise={selectedExercise}
        onClose={() => setSelectedExercise(null)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: {
    padding: spacing.gutter,
    paddingBottom: spacing.xl,
    gap: spacing.sm,
  },
  header: { gap: spacing.lg },
  heading: { gap: spacing.xs, paddingTop: spacing.xs },
  eyebrow: { color: colors.primary, fontSize: 11, fontWeight: '700', letterSpacing: 0.9 },
  title: { color: colors.onSurface, fontSize: 25, fontWeight: '800', letterSpacing: -0.5 },
  subtitle: { color: colors.onSurfaceVariant, fontSize: 13, lineHeight: 19 },
  searchBox: {
    minHeight: 48,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: 13,
    backgroundColor: colors.surfaceContainerLowest,
  },
  searchInput: { flex: 1, minHeight: 46, color: colors.onSurface, fontSize: 14 },
  resultsHeading: {
    minHeight: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  resultsLabel: { color: colors.onSurface, fontSize: 12, fontWeight: '700', letterSpacing: 0.6 },
  resultCount: { color: colors.outline, fontSize: 11, fontWeight: '600' },
  exerciseCard: {
    minHeight: 108,
    marginBottom: spacing.sm,
    padding: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: 15,
    backgroundColor: colors.surfaceContainerLowest,
  },
  cardImage: { width: 88, height: 88, borderRadius: 11, backgroundColor: colors.surfaceContainerLow },
  imageFallback: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceContainerLow,
  },
  cardCopy: { flex: 1, gap: 5 },
  exerciseName: { color: colors.onSurface, fontSize: 13, fontWeight: '700', lineHeight: 18 },
  bodyPart: { color: colors.primary, fontSize: 10, fontWeight: '700' },
  exerciseMetadata: { color: colors.onSurfaceVariant, fontSize: 10, lineHeight: 14 },
  stateCard: {
    minHeight: 170,
    marginTop: spacing.sm,
    padding: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    borderRadius: 15,
    backgroundColor: colors.surfaceContainerLowest,
  },
  stateTitle: { color: colors.onSurface, fontSize: 14, fontWeight: '700', textAlign: 'center' },
  stateText: { color: colors.onSurfaceVariant, fontSize: 12, lineHeight: 18, textAlign: 'center' },
  retryButton: {
    minHeight: 38,
    marginTop: spacing.xs,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    backgroundColor: colors.surfaceContainerLow,
  },
  retryButtonText: { color: colors.primary, fontSize: 12, fontWeight: '700' },
  footer: { alignItems: 'center', gap: spacing.sm, paddingTop: spacing.sm },
  loadMoreButton: {
    minHeight: 40,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    borderRadius: 10,
    backgroundColor: colors.surfaceContainerLow,
  },
  loadMoreText: { color: colors.primary, fontSize: 12, fontWeight: '700' },
  loadMoreError: { color: colors.error, fontSize: 11, textAlign: 'center' },
  attribution: { color: colors.outline, fontSize: 10, textAlign: 'center' },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(11, 28, 48, 0.45)',
  },
  detailSheet: {
    maxHeight: '90%',
    padding: spacing.gutter,
    paddingBottom: spacing.xl,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    backgroundColor: colors.surface,
  },
  modalHeader: {
    minHeight: 42,
    marginBottom: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalEyebrow: { color: colors.primary, fontSize: 10, fontWeight: '700', letterSpacing: 0.8 },
  closeButton: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 18,
    backgroundColor: colors.surfaceContainerLow,
  },
  detailImage: {
    width: '100%',
    height: 205,
    borderRadius: 15,
    backgroundColor: colors.surfaceContainerLow,
  },
  detailTitle: { marginTop: spacing.md, color: colors.onSurface, fontSize: 20, fontWeight: '800' },
  detailMeta: { marginTop: spacing.xs, color: colors.onSurfaceVariant, fontSize: 12, lineHeight: 18 },
  detailSection: { marginTop: spacing.lg, gap: spacing.sm },
  detailSectionTitle: { color: colors.primary, fontSize: 10, fontWeight: '800', letterSpacing: 0.7 },
  detailText: { flex: 1, color: colors.onSurfaceVariant, fontSize: 12, lineHeight: 18 },
  instructionRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  stepNumber: {
    width: 22,
    height: 22,
    overflow: 'hidden',
    borderRadius: 11,
    backgroundColor: colors.surfaceContainerLow,
    color: colors.primary,
    fontSize: 11,
    fontWeight: '700',
    lineHeight: 22,
    textAlign: 'center',
  },
});
