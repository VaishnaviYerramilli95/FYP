import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  ErrorMessage,
  PrimaryButton,
  ScreenContainer,
} from '../../components';
import { useAuth } from '../../context/AuthContext';
import { VoiceButton } from '../../features/voice';
import { AppScreenProps, AppStackParamList } from '../../types';
import { COLORS, RADII, SPACING, TYPOGRAPHY } from '../../utils/theme';

interface DashboardAction {
  title: string;
  teluguLabel: string;
  route: keyof AppStackParamList;
  icon: keyof typeof Ionicons.glyphMap;
  accent: string;
  bgTint: string;
}

const DASHBOARD_ACTIONS: DashboardAction[] = [
  {
    title: 'Check Balance',
    teluguLabel: 'బ్యాలెన్స్ చూడండి',
    route: 'Balance',
    icon: 'wallet-outline',
    accent: COLORS.primary,
    bgTint: COLORS.primaryLight,
  },
  {
    title: 'Send Money',
    teluguLabel: 'డబ్బు పంపండి',
    route: 'SendMoney',
    icon: 'send-outline',
    accent: COLORS.secondary,
    bgTint: COLORS.secondaryLight,
  },
  {
    title: 'Transaction History',
    teluguLabel: 'లావాదేవీల చరిత్ర',
    route: 'TransactionHistory',
    icon: 'receipt-outline',
    accent: COLORS.primary,
    bgTint: COLORS.primaryLight,
  },
  {
    title: 'Scan QR',
    teluguLabel: 'QR స్కాన్ చేయండి',
    route: 'ScanQR',
    icon: 'qr-code-outline',
    accent: COLORS.secondary,
    bgTint: COLORS.secondaryLight,
  },
  {
    title: 'Business Summary',
    teluguLabel: 'వ్యాపార వివరాలు',
    route: 'BusinessSummary',
    icon: 'storefront-outline',
    accent: COLORS.primary,
    bgTint: COLORS.primaryLight,
  },
  {
    title: 'Profile',
    teluguLabel: 'ప్రొఫైల్',
    route: 'Profile',
    icon: 'person-circle-outline',
    accent: COLORS.secondary,
    bgTint: COLORS.secondaryLight,
  },
  {
    title: 'Settings',
    teluguLabel: 'సెట్టింగ్స్',
    route: 'Settings',
    icon: 'settings-outline',
    accent: COLORS.primary,
    bgTint: COLORS.primaryLight,
  },
];

export const HomeScreen: React.FC<AppScreenProps<'Home'>> = ({
  navigation,
}) => {
  const { session, isDemoPreview, signOut } = useAuth();
  const displayName = session?.fullName || 'Guest User';

  return (
    <ScreenContainer>
      <View style={styles.welcomeCard}>
        <View style={styles.welcomeRow}>
          <View style={styles.welcomeTextBlock}>
            <Text style={styles.welcomeLabel}>Welcome to SwarPay</Text>
            <Text style={styles.userName}>{displayName}</Text>
            <Text style={styles.teluguGreeting}>
              నమస్కారం! మీరు ఏమి చేయాలనుకుంటున్నారు?
            </Text>
          </View>
          <View style={styles.avatarCircle}>
            <Ionicons name="person" size={28} color={COLORS.textOnPrimary} />
          </View>
        </View>
      </View>

      {isDemoPreview ? (
        <ErrorMessage
          variant="warning"
          message="Demo UI Preview Mode (Not authenticated with backend). Placeholder screens are active for team integration."
        />
      ) : null}

      <View style={styles.voiceSection}>
        <VoiceButton
          onPress={() => navigation.navigate('VoiceAssistant')}
          label="Tap Mic to Speak"
          teluguLabel="తెలుగులో మాట్లాడండి (Voice Assistant)"
        />
      </View>

      <Text style={styles.sectionTitle}>Quick Actions</Text>

      <View style={styles.grid}>
        {DASHBOARD_ACTIONS.map((item) => (
          <TouchableOpacity
            key={item.route}
            activeOpacity={0.85}
            onPress={() => navigation.navigate(item.route)}
            accessibilityRole="button"
            accessibilityLabel={item.title}
            style={styles.actionCard}
          >
            <View style={[styles.iconCircle, { backgroundColor: item.bgTint }]}>
              <Ionicons name={item.icon} size={30} color={item.accent} />
            </View>
            <Text style={styles.cardTitle}>{item.title}</Text>
            <Text style={styles.cardSubtitle}>{item.teluguLabel}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.logoutSection}>
        <PrimaryButton
          title="Logout"
          iconName="log-out-outline"
          onPress={() => void signOut()}
          variant="outline"
        />
      </View>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  welcomeCard: {
    backgroundColor: COLORS.primary,
    borderRadius: RADII.lg,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
  },
  welcomeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  welcomeTextBlock: {
    flex: 1,
    paddingRight: SPACING.sm,
  },
  welcomeLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.primaryLight,
  },
  userName: {
    ...TYPOGRAPHY.title,
    color: COLORS.textOnPrimary,
  },
  teluguGreeting: {
    ...TYPOGRAPHY.caption,
    color: COLORS.secondaryLight,
    marginTop: 4,
  },
  avatarCircle: {
    width: 52,
    height: 52,
    borderRadius: RADII.full,
    backgroundColor: COLORS.primaryDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  voiceSection: {
    marginBottom: SPACING.lg,
  },
  sectionTitle: {
    ...TYPOGRAPHY.heading,
    marginBottom: SPACING.sm,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  actionCard: {
    width: '48%',
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    minHeight: 136,
    justifyContent: 'center',
  },
  iconCircle: {
    width: 52,
    height: 52,
    borderRadius: RADII.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.sm,
  },
  cardTitle: {
    ...TYPOGRAPHY.subheading,
    fontSize: 17,
    color: COLORS.textPrimary,
  },
  cardSubtitle: {
    ...TYPOGRAPHY.caption,
    fontSize: 13,
    marginTop: 2,
  },
  logoutSection: {
    marginTop: SPACING.sm,
    marginBottom: SPACING.lg,
  },
});
