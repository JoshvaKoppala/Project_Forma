import React, { useState, useEffect } from 'react';
import { Alert, StyleSheet, View, ActivityIndicator } from 'react-native';
import { storageService } from './src/services/storageService';
import { authService } from './src/services/authService';
import { clientLogger } from './src/services/clientLogger';
import LoginScreen from './src/screens/LoginScreen';
import DashboardScreen from './src/screens/DashboardScreen';

export default function App() {
  const [loading, setLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState(null);

  // 1. App Startup: Check for saved token (Silent Login)
  useEffect(() => {
    const checkSavedSession = async () => {
      const startedAt = Date.now();
      clientLogger.info('session.restore.started');
      try {
        const token = await storageService.getToken();
        if (token) {
          clientLogger.info('session.restore.token_found');
          const data = await authService.fetchDashboard(token);
          setDashboardData(data);
          clientLogger.info('session.restore.succeeded', {
            durationMs: Date.now() - startedAt,
          });
        } else {
          clientLogger.info('session.restore.no_saved_token');
        }
      } catch (error) {
        clientLogger.error('session.restore.failed', error, {
          durationMs: Date.now() - startedAt,
        });
        if (error.status === 401) {
          await storageService.removeToken();
          clientLogger.warn('session.restore.token_removed', { reason: 'unauthorized' });
        } else {
          clientLogger.warn('session.restore.token_preserved', {
            reason: 'non_authentication_failure',
          });
        }
      } finally {
        setLoading(false);
        clientLogger.info('app.startup.ready', {
          durationMs: Date.now() - startedAt,
        });
      }
    };

    checkSavedSession();
  }, []);

  // 2. Logout Handler
  const handleLogout = async () => {
    clientLogger.info('session.logout.started');
    try {
      await storageService.removeToken();
      setDashboardData(null);
      clientLogger.info('session.logout.succeeded');
    } catch (error) {
      clientLogger.error('session.logout.failed', error);
      Alert.alert(
        'Unable to log out',
        'Your session could not be cleared from this device. Please try again.',
      );
    }
  };

  // 3. Show Loading Spinner on initial launch check
  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  // 4. Render Dashboard Screen if authenticated, otherwise Login Screen
  if (dashboardData) {
    return <DashboardScreen data={dashboardData} onLogout={handleLogout} />;
  }

  return <LoginScreen onLoginSuccess={setDashboardData} />;
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
});