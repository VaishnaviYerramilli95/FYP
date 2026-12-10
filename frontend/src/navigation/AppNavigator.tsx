import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { LoadingIndicator, ScreenContainer } from '../components';
import { useAuth } from '../context/AuthContext';
import { BusinessSummaryScreen } from '../features/business';
import { ScanQrScreen } from '../features/qr';
import { VoiceAssistantScreen } from '../features/voice';
import { HomeScreen } from '../screens/home/HomeScreen';
import { ProfileScreen } from '../screens/profile/ProfileScreen';
import { SettingsScreen } from '../screens/settings/SettingsScreen';
import { BalanceScreen } from '../screens/transactions/BalanceScreen';
import { SendMoneyScreen } from '../screens/transactions/SendMoneyScreen';
import { TransactionHistoryScreen } from '../screens/transactions/TransactionHistoryScreen';
import { AppStackParamList } from '../types';
import { COLORS } from '../utils/theme';
import { AuthNavigator } from './AuthNavigator';

const AppStack = createNativeStackNavigator<AppStackParamList>();

const AuthenticatedStack: React.FC = () => {
  return (
    <AppStack.Navigator
      initialRouteName="Home"
      screenOptions={{
        headerStyle: { backgroundColor: COLORS.primary },
        headerTintColor: COLORS.textOnPrimary,
        headerTitleStyle: { fontWeight: '700', fontSize: 20 },
      }}
    >
      <AppStack.Screen
        name="Home"
        component={HomeScreen}
        options={{ title: 'SwarPay' }}
      />
      <AppStack.Screen
        name="Balance"
        component={BalanceScreen}
        options={{ title: 'Check Balance' }}
      />
      <AppStack.Screen
        name="SendMoney"
        component={SendMoneyScreen}
        options={{ title: 'Send Money' }}
      />
      <AppStack.Screen
        name="TransactionHistory"
        component={TransactionHistoryScreen}
        options={{ title: 'Transaction History' }}
      />
      <AppStack.Screen
        name="ScanQR"
        component={ScanQrScreen}
        options={{ title: 'Scan QR' }}
      />
      <AppStack.Screen
        name="BusinessSummary"
        component={BusinessSummaryScreen}
        options={{ title: 'Business Summary' }}
      />
      <AppStack.Screen
        name="Profile"
        component={ProfileScreen}
        options={{ title: 'Profile' }}
      />
      <AppStack.Screen
        name="Settings"
        component={SettingsScreen}
        options={{ title: 'Settings' }}
      />
      <AppStack.Screen
        name="VoiceAssistant"
        component={VoiceAssistantScreen}
        options={{ title: 'Voice Assistant' }}
      />
    </AppStack.Navigator>
  );
};

export const AppNavigator: React.FC = () => {
  const { isLoading, isAuthenticated, isDemoPreview } = useAuth();

  if (isLoading) {
    return (
      <ScreenContainer scrollable={false}>
        <LoadingIndicator message="Starting SwarPay..." />
      </ScreenContainer>
    );
  }

  return (
    <NavigationContainer>
      {isAuthenticated || isDemoPreview ? (
        <AuthenticatedStack />
      ) : (
        <AuthNavigator />
      )}
    </NavigationContainer>
  );
};
