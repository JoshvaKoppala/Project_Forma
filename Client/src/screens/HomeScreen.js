/**
 * HomeScreen.js
 *
 * The main screen a user sees after logging in.
 *
 * This file is intentionally kept SHORT — it only assembles the
 * pre-built components and wires up their callbacks.
 * All the visual logic lives in the individual component files.
 *
 * Component tree:
 *
 *  <SafeAreaView>                  ← handles notch / status-bar insets
 *    <AppHeader />                 ← Forma brand, assistant badge, and avatar
 *    <ScrollView>                  ← scrollable content area
 *      <WorkoutDashboardScreen />  ← workout-first home dashboard
 *    </ScrollView>
 *    <View (bottom bar)>
 *      <ChatInputBar />            ← floating text input
 *      <BottomNavBar />            ← Home / Workout / AI / Profile tabs
 *    </View>
 *  </SafeAreaView>
 *
 * Props:
 *  - data      (any)       – user / session data from the auth service
 *  - onLogout  (function)  – called when the user confirms logout
 */

import React, { useEffect, useState } from 'react';
import {
  Alert,
  ActivityIndicator,
  View,
  ScrollView,
  StyleSheet,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
  Text,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';

// ── Import all components from the single barrel export ───────────────────────
import {
  AppHeader,
  WelcomeCard,
  InstantActions,
  RecentQueries,
  SessionControls,
  ChatInputBar,
  BottomNavBar,
} from '../components';

import { colors, spacing } from '../theme';
import { aiAgentService } from '../services/aiAgentService';
import { clientLogger } from '../services/clientLogger';
import { storageService } from '../services/storageService';
import HistoryScreen from './HistoryScreen';
import RagScreen from './RagScreen';
import ExerciseLibraryScreen from './ExerciseLibraryScreen';
import WorkoutDashboardScreen from './WorkoutDashboardScreen';

function getDisplayName(data) {
  if (typeof data === 'string') return data.trim() || 'there';
  if (data && typeof data === 'object') {
    const name = data.name || data.username || data.preferred_username || data.email;
    if (typeof name === 'string' && name.trim()) return name.trim();
  }
  return 'there';
}

// ─── Main Screen ──────────────────────────────────────────────────────────────
export default function HomeScreen({ data, onLogout }) {
  // Which bottom tab and AI subview are active.
  const [activeTab, setActiveTab] = useState('home');
  const [aiView, setAiView] = useState('chat');

  // Text currently typed into the chat input bar
  const [chatInput, setChatInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [usePdfContext, setUsePdfContext] = useState(true);
  const [recentQueries, setRecentQueries] = useState([]);
  const [messages, setMessages] = useState([]);
  const [activeFileId, setActiveFileId] = useState(null);
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const username = getDisplayName(data) === 'there' ? '' : getDisplayName(data);
  const displayName = getDisplayName(data);

  useEffect(() => {
    let isMounted = true;

    if (!username) {
      setRecentQueries([]);
      return () => {
        isMounted = false;
      };
    }

    setRecentQueries([]);
    clientLogger.info('history.recent_queries.load.started');
    storageService.getRecentQueries(username)
      .then((queries) => {
        if (isMounted) {
          setRecentQueries(queries);
          clientLogger.info('history.recent_queries.load.succeeded', {
            count: queries.length,
          });
        }
      })
      .catch((error) => {
        clientLogger.error('history.recent_queries.load.failed', error);
        Alert.alert(
          'Unable to load recent queries',
          error instanceof Error ? error.message : 'An unexpected error occurred.',
        );
      });

    return () => {
      isMounted = false;
    };
  }, [username]);

  // ── Handlers ────────────────────────────────────────────────────────────────

  const handleSend = async () => {
    const prompt = chatInput.trim();
    if (!prompt || isSending) return;

    const userMessageId = `${Date.now()}-user`;
    const startedAt = Date.now();
    clientLogger.info('chat.send.started', {
      contextEnabled: usePdfContext,
      hasFileContext: Boolean(activeFileId),
    });
    setIsSending(true);
    setMessages((currentMessages) => [
      ...currentMessages,
      { id: userMessageId, role: 'user', text: prompt },
    ]);
    try {
      const answer = usePdfContext
        ? await aiAgentService.askWithContext(prompt, activeFileId)
        : await aiAgentService.askDirectly(prompt);
      setChatInput((currentInput) => currentInput === prompt ? '' : currentInput);
      setMessages((currentMessages) => [
        ...currentMessages,
        { id: `${Date.now()}-assistant`, role: 'assistant', text: answer || 'The AI returned an empty response.' },
      ]);
      clientLogger.info('chat.send.succeeded', {
        durationMs: Date.now() - startedAt,
      });

      if (username) {
        try {
          await storageService.addRecentQuery(username, prompt, usePdfContext);
          const queries = await storageService.getRecentQueries(username);
          setRecentQueries(queries);
          clientLogger.info('history.recent_queries.save.succeeded', {
            count: queries.length,
          });
        } catch (error) {
          clientLogger.error('history.recent_queries.save.failed', error);
          Alert.alert(
            'Query completed, but history was not saved',
            error instanceof Error ? error.message : 'An unexpected error occurred.',
          );
        }
      }

    } catch (error) {
      setMessages((currentMessages) =>
        currentMessages.filter((message) => message.id !== userMessageId),
      );
      clientLogger.error('chat.send.failed', error, {
        durationMs: Date.now() - startedAt,
      });
      Alert.alert(
        'Unable to send message',
        error instanceof Error ? error.message : 'An unexpected error occurred.',
      );
    } finally {
      setIsSending(false);
    }
  };

  // Called when user taps a recent query row
  const handleQueryPress = (queryId) => {
    const query = recentQueries.find((item) => item.id === queryId);
    if (!query) return;
    setChatInput(query.title);
    setAiView('chat');
    setActiveTab('ai');
  };

  const handleSelectHistoryPrompt = (prompt) => {
    setChatInput(prompt);
    setMessages([]);
    setAiView('chat');
    setActiveTab('ai');
  };

  const handleActionPress = (actionId) => {
    setAiView(actionId === 'knowledge' ? 'knowledge' : 'chat');
    setActiveTab('ai');
  };

  const handleStartContextChat = (prompt) => {
    setUsePdfContext(true);
    setChatInput(prompt || '');
    setMessages([]);
    setAiView('chat');
    setActiveTab('ai');
  };

  // ── Render ──────────────────────────────────────────────────────────────────
  return (
    <KeyboardAvoidingView
      style={styles.keyboardAvoidingView}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <StatusBar barStyle="dark-content" backgroundColor={colors.surface} />

        {/* ── Top bar ── */}
        <AppHeader onAvatarPress={() => setActiveTab('profile')} />

        {activeTab === 'home' ? (
          <WorkoutDashboardScreen
            userName={displayName}
            onStartWorkout={() => setActiveTab('workout')}
            onOpenAI={() => {
              setAiView('chat');
              setActiveTab('ai');
            }}
          />
        ) : activeTab === 'workout' ? (
          <ExerciseLibraryScreen />
        ) : activeTab === 'ai' ? (
          <>
            <View style={styles.aiNavigation}>
              {[
                { key: 'chat', label: 'AI chat', icon: 'chat-bubble-outline' },
                { key: 'knowledge', label: 'Knowledge', icon: 'menu-book' },
                { key: 'history', label: 'History', icon: 'history' },
              ].map((item) => (
                <TouchableOpacity
                  key={item.key}
                  style={[styles.aiNavigationItem, aiView === item.key && styles.aiNavigationItemActive]}
                  onPress={() => setAiView(item.key)}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: aiView === item.key }}
                >
                  <MaterialIcons
                    name={item.icon}
                    size={16}
                    color={aiView === item.key ? colors.primary : colors.onSurfaceVariant}
                  />
                  <Text style={[styles.aiNavigationLabel, aiView === item.key && styles.aiNavigationLabelActive]}>
                    {item.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            {aiView === 'chat' ? (
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {messages.length > 0 ? (
              <View style={styles.conversation}>
                <View style={styles.conversationHeader}>
                  <View>
                    <Text style={styles.conversationEyebrow}>FORMA AI</Text>
                    <Text style={styles.conversationTitle}>Your conversation</Text>
                  </View>
                  <TouchableOpacity
                    style={[styles.newChatButton, isSending && styles.disabledAction]}
                    onPress={() => {
                      setMessages([]);
                      setChatInput('');
                    }}
                    disabled={isSending}
                    accessibilityRole="button"
                    accessibilityLabel="Start a new chat"
                    accessibilityState={{ disabled: isSending }}
                  >
                    <MaterialIcons name="add" size={18} color={colors.primary} />
                    <Text style={styles.newChatText}>New chat</Text>
                  </TouchableOpacity>
                </View>
                {messages.map((message) => (
                  <View
                    key={message.id}
                    style={[
                      styles.messageBubble,
                      message.role === 'user' ? styles.userMessage : styles.assistantMessage,
                    ]}
                  >
                    {message.role === 'assistant' && (
                      <View style={styles.messageBrand}>
                        <MaterialIcons name="auto-awesome" size={15} color={colors.primary} />
                        <Text style={styles.messageBrandText}>FORMA AI</Text>
                      </View>
                    )}
                    <Text
                      style={[
                        styles.messageText,
                        message.role === 'user' && styles.userMessageText,
                      ]}
                    >
                      {message.text}
                    </Text>
                  </View>
                ))}
                {isSending && (
                  <View style={[styles.messageBubble, styles.assistantMessage, styles.typingBubble]}>
                    <ActivityIndicator size="small" color={colors.primary} />
                    <Text style={styles.typingText}>Forma is thinking...</Text>
                  </View>
                )}
              </View>
            ) : (
              <>
                <WelcomeCard
                  userName={displayName}
                  onPrimaryAction={() => {
                    setChatInput('What can you help me with?');
                  }}
                />
                <InstantActions onActionPress={handleActionPress} />
                <RecentQueries
                  queries={recentQueries.slice(0, 3)}
                  onViewHistory={() => setAiView('history')}
                  onQueryPress={handleQueryPress}
                />
              </>
            )}
          </ScrollView>
            ) : aiView === 'knowledge' ? (
          <RagScreen
            useContext={usePdfContext}
            uploadedFiles={uploadedFiles}
            onStartChat={handleStartContextChat}
            onFileUploaded={(file) => {
              setActiveFileId(file.fileId || null);
              setUploadedFiles((files) => [
                { name: file.fileName, fileId: file.fileId },
                ...files.filter((item) => item.fileId !== file.fileId),
              ]);
            }}
          />
            ) : (
          <HistoryScreen
            queries={recentQueries}
            onSelectQuery={handleSelectHistoryPrompt}
          />
            )}
          </>
        ) : (
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.profileContent}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.profileCard}>
              <View style={styles.profileAvatar}>
                <MaterialIcons name="person" size={30} color={colors.onPrimary} />
              </View>
              <Text style={styles.profileName}>{displayName}</Text>
              <Text style={styles.profileCaption}>Your Forma account</Text>
            </View>
            <SessionControls onLogout={onLogout} />
          </ScrollView>
        )}

        <View style={styles.bottomBar}>
          {activeTab === 'ai' && aiView === 'chat' && (
            <ChatInputBar
              value={chatInput}
              onChangeText={setChatInput}
              onSend={handleSend}
              isSending={isSending}
              useContext={usePdfContext}
              onToggleContext={() => setUsePdfContext((enabled) => !enabled)}
            />
          )}
          <BottomNavBar activeTab={activeTab} onTabPress={setActiveTab} />
        </View>
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  keyboardAvoidingView: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
    backgroundColor: colors.surface,
  },

  aiNavigation: {
    minHeight: 48,
    paddingHorizontal: spacing.gutter,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
  },
  aiNavigationItem: {
    flex: 1,
    minHeight: 36,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    borderRadius: 10,
  },
  aiNavigationItemActive: {
    backgroundColor: colors.surfaceContainerLow,
  },
  aiNavigationLabel: {
    color: colors.onSurfaceVariant,
    fontSize: 11,
    fontWeight: '600',
  },
  aiNavigationLabelActive: {
    color: colors.primary,
    fontWeight: '700',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.gutter,
    gap: spacing.lg,
    paddingBottom: 120,   // extra room so content isn't hidden behind bottom bar
  },
  conversation: {
    gap: spacing.md,
  },
  conversationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  conversationEyebrow: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  conversationTitle: {
    marginTop: 3,
    color: colors.onSurface,
    fontSize: 21,
    fontWeight: '800',
  },
  newChatButton: {
    minHeight: 40,
    paddingHorizontal: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: 10,
    backgroundColor: colors.surfaceContainerLow,
  },
  disabledAction: {
    opacity: 0.5,
  },
  newChatText: { color: colors.primary, fontSize: 12, fontWeight: '700' },
  messageBubble: {
    maxWidth: '92%',
    padding: spacing.md,
    borderRadius: 16,
    gap: spacing.sm,
  },
  userMessage: {
    alignSelf: 'flex-end',
    backgroundColor: colors.primary,
    borderBottomRightRadius: 5,
  },
  assistantMessage: {
    alignSelf: 'flex-start',
    backgroundColor: colors.surfaceContainerLowest,
    borderBottomLeftRadius: 5,
  },
  typingBubble: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  typingText: { color: colors.onSurfaceVariant, fontSize: 13 },
  messageBrand: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  messageBrandText: {
    color: colors.primary,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  messageText: { color: colors.onSurface, fontSize: 14, lineHeight: 21 },
  userMessageText: { color: colors.onPrimary },
  profileContent: {
    padding: spacing.gutter,
    gap: spacing.lg,
  },
  profileCard: {
    padding: spacing.xl,
    alignItems: 'center',
    borderRadius: 16,
    backgroundColor: colors.surfaceContainerLowest,
    gap: spacing.sm,
  },
  profileAvatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
  },
  profileName: { color: colors.onSurface, fontSize: 20, fontWeight: '700' },
  profileCaption: { color: colors.onSurfaceVariant, fontSize: 13 },

  // Pinned footer ──────────────────────────────────────
  bottomBar: {
    backgroundColor: colors.surface,
    // top shadow (upward)
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.05,
    shadowRadius: 20,
    elevation: 8,
  },
});