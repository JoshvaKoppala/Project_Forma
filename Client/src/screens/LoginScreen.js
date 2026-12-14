import React, { useState } from 'react';

import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';
import * as AuthSession from 'expo-auth-session';
import { CONFIG } from '../config/config';
import { authService } from '../services/authService';
import { storageService } from '../services/storageService';
import { clientLogger } from '../services/clientLogger';
import { colors, spacing } from '../theme';



WebBrowser.maybeCompleteAuthSession();



export default function LoginScreen({ onLoginSuccess }) {

  const [username, setUsername] = useState('');

  const [password, setPassword] = useState('');

  const [loading, setLoading] = useState(false);



  // 1. Password Login Handler

  const handlePasswordLogin = async () => {
    const startedAt = Date.now();

    if (!username.trim() || !password.trim()) {
      clientLogger.warn('auth.password.validation_failed', {
        usernameProvided: Boolean(username.trim()),
        passwordProvided: Boolean(password.trim()),
      });

      Alert.alert('Validation Error', 'Please enter both username and password.');

      return;

    }



    setLoading(true);
    clientLogger.info('auth.password.flow.started');

    try {

      // Step A: Get JWT from Keycloak via authService

      const token = await authService.loginWithPassword(username, password);

      await storageService.saveToken(token);

      const dashboard = await authService.fetchDashboard(token);

      onLoginSuccess(dashboard);
      clientLogger.info('auth.password.flow.succeeded', {
        durationMs: Date.now() - startedAt,
      });

    } catch (error) {

      clientLogger.error('auth.password.flow.failed', error, {
        durationMs: Date.now() - startedAt,
      });

      Alert.alert('Login Failed', error.message);

    } finally {

      setLoading(false);

    }

  };



  // 2. Social Login Handler (Google / GitHub)

  const handleSocialLogin = async (provider) => {
    const startedAt = Date.now();
    clientLogger.info('auth.social.flow.started', { provider });

    try {

      setLoading(true);

      const redirectUri = AuthSession.makeRedirectUri();

      const idpHint = provider.toLowerCase();



      const authUrl =

        `${CONFIG.KEYCLOAK_AUTH_URL}` +

        `?client_id=${CONFIG.CLIENT_ID}` +

        `&response_type=code` +

        `&scope=openid` +

        `&redirect_uri=${encodeURIComponent(redirectUri)}` +

        `&kc_idp_hint=${idpHint}`;



      const result = await WebBrowser.openAuthSessionAsync(authUrl, redirectUri);
      clientLogger.info('auth.social.browser.completed', {
        provider,
        resultType: result.type,
      });



      if (result.type === 'success' && result.url) {

        // IGNORE empty redirect bursts that don't contain a code or error
        if (!result.url.includes('code=') && !result.url.includes('error=')) {
          clientLogger.warn('auth.social.callback.incomplete', { provider });
          return;

        }



        const codeMatch = result.url.match(/[?&]code=([^&]+)/);

        const code = codeMatch ? decodeURIComponent(codeMatch[1]) : null;



        const errorMatch = result.url.match(/[?&]error=([^&]+)/);

        const error = errorMatch ? decodeURIComponent(errorMatch[1]) : null;



        if (error) {

          throw new Error(`Authentication error: ${error}`);

        }



        if (!code) {
          clientLogger.warn('auth.social.callback.missing_code', { provider });
          return;
        }

        // Proceed with your token exchange...

        try {

          const token = await authService.exchangeSocialCode(code, redirectUri);
          await storageService.saveToken(token);
          const dashboard = await authService.fetchDashboard(token);

          onLoginSuccess(dashboard);
          clientLogger.info('auth.social.flow.succeeded', {
            provider,
            durationMs: Date.now() - startedAt,
          });

        } catch (exchangeError) {

          clientLogger.error('auth.social.flow.failed', exchangeError, {
            provider,
            durationMs: Date.now() - startedAt,
          });

          Alert.alert('Login Failed', exchangeError.message || 'Failed to exchange token with server.');

        }

      }

    } catch (error) {

      clientLogger.error('auth.social.flow.failed', error, {
        provider,
        durationMs: Date.now() - startedAt,
      });

      Alert.alert('Social Login Failed', error.message);

    } finally {

      setLoading(false);

    }

  };



  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.keyboardAvoidingView}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.card}>
            <View style={styles.brandMark}>
              <MaterialIcons name="auto-awesome" size={24} color={colors.onPrimary} />
            </View>
            <Text style={styles.title}>Forma</Text>
            <Text style={styles.subtitle}>Sign in to continue</Text>



            <TextInput
              style={styles.input}
              placeholder="Username"
              placeholderTextColor={colors.outline}
              value={username}
              onChangeText={setUsername}
              autoCapitalize="none"
              autoCorrect={false}
              accessibilityLabel="Username"
              editable={!loading}
            />
            <TextInput
              style={styles.input}
              placeholder="Password"
              placeholderTextColor={colors.outline}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoCapitalize="none"
              accessibilityLabel="Password"
              returnKeyType="go"
              onSubmitEditing={handlePasswordLogin}
              editable={!loading}
            />
            <TouchableOpacity
              style={[
                styles.button,
                (loading || !username.trim() || !password.trim()) && styles.buttonDisabled,
              ]}
              onPress={handlePasswordLogin}
              disabled={loading || !username.trim() || !password.trim()}
              accessibilityRole="button"
            >
              {loading ? (
                <ActivityIndicator color={colors.onPrimary} />
              ) : (
                <Text style={styles.buttonText}>Log In</Text>
              )}
            </TouchableOpacity>

            <View style={styles.dividerContainer}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>OR</Text>
              <View style={styles.dividerLine} />
            </View>

            <TouchableOpacity
              style={[styles.socialButton, styles.googleButton, loading && styles.buttonDisabled]}
              onPress={() => handleSocialLogin('Google')}
              disabled={loading}
              accessibilityRole="button"
            >
              <Text style={styles.googleButtonText}>Sign in with Google</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.socialButton, styles.githubButton, loading && styles.buttonDisabled]}
              onPress={() => handleSocialLogin('GitHub')}
              disabled={loading}
              accessibilityRole="button"
            >
              <Text style={styles.githubButtonText}>Sign in with GitHub</Text>
            </TouchableOpacity>

          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  keyboardAvoidingView: {
    flex: 1,
  },
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.gutter,
  },
  card: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: 24,
    padding: spacing.xl,
    alignItems: 'center',
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 24,
    elevation: 3,
  },
  brandMark: {
    width: 56,
    height: 56,
    borderRadius: 18,
    marginBottom: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
  },
  title: {
    fontSize: 30,
    fontWeight: '800',
    color: colors.onSurface,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 14,
    color: colors.onSurfaceVariant,
    textAlign: 'center',
    marginTop: spacing.xs,
    marginBottom: spacing.lg,
  },
  input: {
    width: '100%',
    height: 52,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 16,
    marginBottom: 16,
    color: colors.onSurface,
    backgroundColor: colors.background,
  },
  button: {
    width: '100%',
    height: 50,
    backgroundColor: colors.primary,
    borderRadius: 12,

    justifyContent: 'center',

    alignItems: 'center',

    marginTop: 8,

  },

  buttonDisabled: {
    opacity: 0.55,
  },

  buttonText: {

    color: colors.onPrimary,

    fontSize: 16,

    fontWeight: '600',

  },

  dividerContainer: {

    flexDirection: 'row',

    alignItems: 'center',

    marginVertical: 20,

  },

  dividerLine: {

    flex: 1,

    height: 1,

    backgroundColor: colors.outlineVariant,

  },

  dividerText: {

    marginHorizontal: 10,

    color: colors.outline,

    fontSize: 14,

  },

  socialButton: {
    width: '100%',
    height: 48,
    borderRadius: 12,

    justifyContent: 'center',

    alignItems: 'center',

    marginBottom: 12,

    borderWidth: 1,

  },

  googleButton: {
    backgroundColor: colors.surfaceContainerLowest,
    borderColor: colors.outlineVariant,

  },

  googleButtonText: {

    color: colors.onSurface,

    fontSize: 15,

    fontWeight: '600',

  },

  githubButton: {

    backgroundColor: colors.onSurface,
    borderColor: colors.onSurface,

  },

  githubButtonText: {

    color: colors.onPrimary,

    fontSize: 15,

    fontWeight: '600',

  },

});
