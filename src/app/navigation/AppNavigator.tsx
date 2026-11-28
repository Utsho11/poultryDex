import React, { useState, useEffect } from 'react';
import { View, Text, ActivityIndicator, Image, StyleSheet } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createNavigationContainerRef } from '@react-navigation/native';
import * as SplashScreen from 'expo-splash-screen';

import { useAuth } from '../../features/auth';
import { LoginScreen } from '../../features/auth';
import { ProfileScreen } from '../../features/auth';
import { FirmSelectionScreen } from '../../features/farms';
import { BatchDashboardScreen, BatchesScreen } from '../../features/batches';
import { DailyReportScreen } from '../../features/daily-logs';
import { FeedStockHistoryScreen, FeedCategoriesScreen } from '../../features/feed';
import { ActivityLogScreen, ReportsScreen } from '../../features/reports';
import { SalesScreen } from '../../features/sales';
import { ExpensesScreen } from '../../features/expenses';
import { TeamScreen } from '../../features/team';
import { MainTabs } from './MainTabs';
import { colors, APP_SPLASH } from '../../core/theme';

const Stack = createNativeStackNavigator();
export const navigationRef = createNavigationContainerRef<any>();

export function AppNavigator() {
  const { isAuthenticated, loading } = useAuth();
  const [splashFinished, setSplashFinished] = useState(false);

  useEffect(() => {
    // Dismiss native splash screen safely
    SplashScreen.hideAsync().catch(() => {});

    // Ensure the modern designer opening screen is displayed for 2 seconds on app launch
    const timer = setTimeout(() => {
      setSplashFinished(true);
    }, 2000);

    return () => clearTimeout(timer);
  }, []);

  // Dedicated Opening Splash Screen displaying the full textured PoultryDex branding
  if (loading || !splashFinished) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: '#FAF7F2',
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        <Image
          source={APP_SPLASH}
          style={{ width: '100%', height: '100%' }}
          resizeMode="contain"
        />
        <View style={{ position: 'absolute', bottom: 65, alignItems: 'center' }}>
          <ActivityIndicator size="small" color={colors.brand} />
          <Text
            style={{
              fontSize: 12,
              color: colors.textMuted,
              fontWeight: '600',
              marginTop: 10,
              letterSpacing: 0.3,
            }}
          >
            Initializing Farm Workspace...
          </Text>
        </View>
      </View>
    );
  }

  return (
    <Stack.Navigator id="root-stack" screenOptions={{ headerShown: false }}>
      {isAuthenticated ? (
        <>
          <Stack.Screen name="FirmSelection" component={FirmSelectionScreen} />
          <Stack.Screen name="Main" component={MainTabs} />
          <Stack.Screen
            name="BatchDashboard"
            component={BatchDashboardScreen}
          />
          <Stack.Screen name="DailyReport" component={DailyReportScreen} />
          <Stack.Screen
            name="FeedStockHistory"
            component={FeedStockHistoryScreen}
          />
          <Stack.Screen
            name="FeedCategories"
            component={FeedCategoriesScreen}
          />
          <Stack.Screen
            name="ActivityLog"
            component={ActivityLogScreen}
          />
          <Stack.Screen
            name="Profile"
            component={ProfileScreen}
          />
          <Stack.Screen
            name="Batches"
            component={BatchesScreen}
          />
          <Stack.Screen
            name="Sales"
            component={SalesScreen}
          />
          <Stack.Screen
            name="Expenses"
            component={ExpensesScreen}
          />
          <Stack.Screen
            name="Reports"
            component={ReportsScreen}
          />
          <Stack.Screen
            name="Team"
            component={TeamScreen}
          />
        </>
      ) : (
        <Stack.Screen name="Login" component={LoginScreen} />
      )}
    </Stack.Navigator>
  );
}
