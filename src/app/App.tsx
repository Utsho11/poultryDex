import React, { useEffect } from 'react';
import { StatusBar } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import * as SplashScreen from 'expo-splash-screen';

import { AppProviders } from './providers';
import { AppNavigator, navigationRef } from './navigation';
import { CustomDrawer } from '../features/farms';

export { navigationRef };

export default function App() {
  useEffect(() => {
    // Dismiss native splash screen promptly so our custom branded opening screen displays
    SplashScreen.hideAsync().catch(() => {});
  }, []);

  return (
    <AppProviders>
      <NavigationContainer ref={navigationRef}>
        <StatusBar barStyle="dark-content" />
        <AppNavigator />
        <CustomDrawer navigation={navigationRef} />
      </NavigationContainer>
    </AppProviders>
  );
}
