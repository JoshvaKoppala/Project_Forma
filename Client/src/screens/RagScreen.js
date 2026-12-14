import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { colors, spacing } from '../theme';
import { clientLogger } from '../services/clientLogger';
import { fileUploadService } from '../services/fileUploadService';

const SUGGESTIONS = [
  'Summarize the key ideas',
  'Find a specific detail',
  'Explain this in simple terms',
];

export default function RagScreen({
  useContext,
  onStartChat,
  onFileUploaded,
  uploadedFiles = [],
}) {
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  const handleSelectFile = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'application/pdf',
        copyToCacheDirectory: true,
      });
      if (!result.canceled) {
        const file = result.assets[0];
        setSelectedFile(file);
        clientLogger.info('document_picker.selection.succeeded', {
          fileSizeBytes: Number.isFinite(file.size) ? file.size : undefined,
          mimeType: file.mimeType || 'unknown',
        });
      } else {
        clientLogger.info('document_picker.selection.cancelled');
      }
    } catch (error) {
      clientLogger.error('document_picker.selection.failed', error);
      Alert.alert(
        'Unable to select file',
        error instanceof Error ? error.message : 'An unexpected error occurred.',
      );
    }
  };

  const handleUpload = async () => {
    if (!selectedFile || uploading) return;

    setUploading(true);
    try {
      const uploaded = await fileUploadService.upload(selectedFile);
      onFileUploaded?.({
        ...uploaded,
        fileName: uploaded.fileName || selectedFile.name,
      });
      clientLogger.info('file_upload.ui.succeeded', {
        hasFileId: Boolean(uploaded.fileId),
      });
      setSelectedFile(null);
    } catch (error) {
      clientLogger.error('file_upload.ui.failed', error);
      Alert.alert(
        'File upload failed',
        error instanceof Error ? error.message : 'An unexpected error occurred.',
      );
    } finally {
      setUploading(false);
    }
  };

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.heading}>
        <Text style={styles.eyebrow}>KNOWLEDGE ASSISTANT</Text>
        <Text style={styles.title}>Ask with context</Text>
        <Text style={styles.subtitle}>
          Ask questions using Forma's reference material or an uploaded PDF.
        </Text>
      </View>

      <View style={styles.heroCard}>
        <View style={styles.heroIcon}>
          <MaterialIcons name="auto-awesome" size={25} color={colors.primary} />
        </View>
        <Text style={styles.heroTitle}>Ground your questions in knowledge</Text>
        <Text style={styles.heroText}>
          Ask questions using Forma's reference material or an uploaded PDF. Context mode
          includes that information when generating an answer.
        </Text>
        <View style={styles.statusRow}>
          <View style={[styles.statusDot, useContext && styles.statusDotOn]} />
          <Text style={styles.statusText}>
            Context mode is {useContext ? 'on' : 'off'}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.primaryButton}
          onPress={() => onStartChat?.()}
          activeOpacity={0.85}
          accessibilityRole="button"
        >
          <Text style={styles.primaryButtonText}>
            {useContext ? 'Start asking' : 'Turn on context & chat'}
          </Text>
          <MaterialIcons name="arrow-forward" size={18} color={colors.onPrimary} />
        </TouchableOpacity>
      </View>

      <View style={styles.uploadCard}>
        <View style={styles.uploadHeader}>
          <View style={styles.uploadIcon}>
            <MaterialIcons name="upload-file" size={22} color={colors.primary} />
          </View>
          <View style={styles.uploadHeading}>
            <Text style={styles.uploadTitle}>Add a knowledge source</Text>
            <Text style={styles.uploadDescription}>Upload a PDF to make it available for context.</Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.filePicker}
          onPress={handleSelectFile}
          disabled={uploading}
          activeOpacity={0.8}
          accessibilityRole="button"
        >
          <MaterialIcons name="attach-file" size={19} color={colors.primary} />
          <Text style={styles.filePickerText} numberOfLines={1}>
            {selectedFile?.name || 'Choose a PDF file'}
          </Text>
          <MaterialIcons name="folder-open" size={19} color={colors.outline} />
        </TouchableOpacity>

        {selectedFile && (
          <TouchableOpacity
            style={styles.uploadButton}
            onPress={handleUpload}
            disabled={uploading}
            activeOpacity={0.85}
            accessibilityRole="button"
          >
            {uploading ? (
              <ActivityIndicator color={colors.onPrimary} />
            ) : (
              <>
                <MaterialIcons name="cloud-upload" size={18} color={colors.onPrimary} />
                <Text style={styles.uploadButtonText}>Upload PDF</Text>
              </>
            )}
          </TouchableOpacity>
        )}

        {uploadedFiles.length > 0 && (
          <View style={styles.uploadedList}>
            <Text style={styles.uploadedHeading}>UPLOADED</Text>
            {uploadedFiles.map((file, index) => (
              <View key={`${file.name}-${index}`} style={styles.uploadedFile}>
                <MaterialIcons name="task-alt" size={18} color={colors.tertiary} />
                <Text style={styles.uploadedFileName} numberOfLines={1}>{file.name}</Text>
                <Text style={styles.uploadedStatus}>Uploaded</Text>
              </View>
            ))}
          </View>
        )}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>TRY ASKING</Text>
        {SUGGESTIONS.map((suggestion, index) => (
          <TouchableOpacity
            key={suggestion}
            style={styles.suggestion}
            onPress={() => onStartChat?.(suggestion)}
            activeOpacity={0.8}
            accessibilityRole="button"
          >
            <View style={styles.suggestionIcon}>
              <MaterialIcons
                name={index === 0 ? 'summarize' : index === 1 ? 'manage-search' : 'lightbulb-outline'}
                size={19}
                color={colors.primary}
              />
            </View>
            <Text style={styles.suggestionText}>{suggestion}</Text>
            <MaterialIcons name="arrow-forward" size={17} color={colors.outline} />
          </TouchableOpacity>
        ))}
      </View>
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
  subtitle: { color: colors.onSurfaceVariant, fontSize: 14, lineHeight: 20 },
  heroCard: {
    padding: spacing.lg,
    borderRadius: 18,
    backgroundColor: colors.surfaceContainerLowest,
    gap: spacing.md,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 14,
    elevation: 2,
  },
  heroIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceContainerLow,
  },
  heroTitle: { color: colors.onSurface, fontSize: 18, fontWeight: '700' },
  heroText: { color: colors.onSurfaceVariant, fontSize: 13, lineHeight: 20 },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.outline,
  },
  statusDotOn: { backgroundColor: colors.tertiary },
  statusText: { color: colors.onSurfaceVariant, fontSize: 12, fontWeight: '600' },
  primaryButton: {
    minHeight: 48,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    borderRadius: 12,
    backgroundColor: colors.primary,
  },
  primaryButtonText: { color: colors.onPrimary, fontSize: 14, fontWeight: '700' },
  uploadCard: {
    padding: spacing.md,
    borderRadius: 16,
    backgroundColor: colors.surfaceContainerLowest,
    gap: spacing.md,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 1,
  },
  uploadHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  uploadIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceContainerLow,
  },
  uploadHeading: { flex: 1, gap: 3 },
  uploadTitle: { color: colors.onSurface, fontSize: 15, fontWeight: '700' },
  uploadDescription: { color: colors.onSurfaceVariant, fontSize: 12, lineHeight: 17 },
  filePicker: {
    minHeight: 48,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.outlineVariant,
    borderRadius: 11,
    backgroundColor: colors.background,
  },
  filePickerText: { flex: 1, color: colors.onSurface, fontSize: 13, fontWeight: '600' },
  uploadButton: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    borderRadius: 11,
    backgroundColor: colors.primary,
  },
  uploadButtonText: { color: colors.onPrimary, fontSize: 13, fontWeight: '700' },
  uploadedList: { gap: spacing.sm },
  uploadedHeading: { color: colors.onSurfaceVariant, fontSize: 10, fontWeight: '700', letterSpacing: 0.7 },
  uploadedFile: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  uploadedFileName: { flex: 1, color: colors.onSurface, fontSize: 12 },
  uploadedStatus: { color: colors.tertiary, fontSize: 11, fontWeight: '600' },
  section: { gap: spacing.sm },
  sectionTitle: {
    color: colors.onSurface,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.7,
  },
  suggestion: {
    minHeight: 58,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: 12,
    backgroundColor: colors.surfaceContainerLowest,
  },
  suggestionIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceContainerLow,
  },
  suggestionText: { flex: 1, color: colors.onSurface, fontSize: 13, fontWeight: '600' },
});
