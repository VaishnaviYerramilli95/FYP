import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from './src/context/AuthContext';
import { BankAccountProvider } from './src/context/BankAccountContext';
import { LanguageProvider } from './src/context/LanguageContext';
import { AppNavigator } from './src/navigation/AppNavigator';

export default function App() {
  return (
    <SafeAreaProvider>
      <LanguageProvider>
        <AuthProvider>
          <BankAccountProvider>
            <StatusBar style="light" />
            <AppNavigator />
          </BankAccountProvider>
        </AuthProvider>
      </LanguageProvider>
    </SafeAreaProvider>
  );
}
