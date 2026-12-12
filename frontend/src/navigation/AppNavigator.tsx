import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { LoadingIndicator, ScreenContainer } from '../components';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { BusinessSummaryScreen } from '../features/business';
import { QrDetailsScreen, ScanQrScreen } from '../features/qr';
import { VoiceAssistantScreen } from '../features/voice';
import { ManageAccountsScreen } from '../screens/accounts/ManageAccountsScreen';
import { HelpScreen } from '../screens/help/HelpScreen';
import { HomeScreen } from '../screens/home/HomeScreen';
import { ProfileScreen } from '../screens/profile/ProfileScreen';
import { SettingsScreen } from '../screens/settings/SettingsScreen';
import { BalanceScreen } from '../screens/transactions/BalanceScreen';
import { SendMoneyScreen } from '../screens/transactions/SendMoneyScreen';
import { TransactionHistoryScreen } from '../screens/transactions/TransactionHistoryScreen';
import { TutorialScreen } from '../screens/tutorial/TutorialScreen';
import { AppStackParamList } from '../types';
import { COLORS } from '../utils/theme';
import { AuthNavigator } from './AuthNavigator';

const AppStack = createNativeStackNavigator<AppStackParamList>();

const AuthenticatedStack: React.FC<{ initialRoute: 'Home' | 'Tutorial' }> = ({
  initialRoute,
}) => {
  const { t } = useLanguage();

  return (
    <AppStack.Navigator
      initialRouteName={initialRoute}
      screenOptions={{
        headerStyle: { backgroundColor: COLORS.primary },
        headerTintColor: COLORS.textOnPrimary,
        headerTitleStyle: { fontWeight: '700', fontSize: 20 },
      }}
    >
      <AppStack.Screen
        name="Home"
        component={HomeScreen}
        options={{ headerShown: false }}
      />
      <AppStack.Screen
        name="Tutorial"
        component={TutorialScreen}
        options={{ title: t.navigation.tutorial }}
      />
      <AppStack.Screen
        name="Balance"
        component={BalanceScreen}
        options={{ title: t.navigation.balance }}
      />
      <AppStack.Screen
        name="SendMoney"
        component={SendMoneyScreen}
        options={{ title: t.navigation.sendMoney }}
      />
      <AppStack.Screen
        name="TransactionHistory"
        component={TransactionHistoryScreen}
        options={{ title: t.navigation.history }}
      />
      <AppStack.Screen
        name="ScanQR"
        component={ScanQrScreen}
        options={{ title: t.navigation.scanQr }}
      />
      <AppStack.Screen
        name="QrDetails"
        component={QrDetailsScreen}
        options={{ title: t.navigation.qrDetails }}
      />
      <AppStack.Screen
        name="BusinessSummary"
        component={BusinessSummaryScreen}
        options={{ title: t.navigation.businessSummary }}
      />
      <AppStack.Screen
        name="ManageAccounts"
        component={ManageAccountsScreen}
        options={{ title: t.navigation.manageAccounts }}
      />
      <AppStack.Screen
        name="Help"
        component={HelpScreen}
        options={{ title: t.navigation.help }}
      />
      <AppStack.Screen
        name="Profile"
        component={ProfileScreen}
        options={{ title: t.navigation.profile }}
      />
      <AppStack.Screen
        name="Settings"
        component={SettingsScreen}
        options={{ title: t.navigation.settings }}
      />
      <AppStack.Screen
        name="VoiceAssistant"
        component={VoiceAssistantScreen}
        options={{ title: t.navigation.voiceAssistant }}
      />
    </AppStack.Navigator>
  );
};

export const AppNavigator: React.FC = () => {
  const { isLoading, isAuthenticated, isDemoPreview, showTutorialOnEntry } =
    useAuth();
  const { isLanguageLoaded, t } = useLanguage();

  if (isLoading || !isLanguageLoaded) {
    return (
      <ScreenContainer scrollable={false}>
        <LoadingIndicator message={t.common.loading} />
      </ScreenContainer>
    );
  }

  return (
    <NavigationContainer>
      {isAuthenticated || isDemoPreview ? (
        <AuthenticatedStack
          initialRoute={showTutorialOnEntry ? 'Tutorial' : 'Home'}
        />
      ) : (
        <AuthNavigator />
      )}
    </NavigationContainer>
  );
};
