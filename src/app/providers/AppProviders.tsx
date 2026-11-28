import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AlertProvider } from '../../context/AlertContext';
import { AuthProvider } from '../../features/auth/context/AuthContext';
import { DrawerProvider } from '../../features/farms/context/DrawerContext';
import { ModalProvider } from '../../core/context/ModalContext';

export interface AppProvidersProps {
  children: React.ReactNode;
}

export const AppProviders: React.FC<AppProvidersProps> = ({ children }) => {
  return (
    <SafeAreaProvider>
      <ModalProvider>
        <AlertProvider>
          <AuthProvider>
            <DrawerProvider>
              {children}
            </DrawerProvider>
          </AuthProvider>
        </AlertProvider>
      </ModalProvider>
    </SafeAreaProvider>
  );
};
