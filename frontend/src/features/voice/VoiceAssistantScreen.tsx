import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { PrimaryButton, ScreenContainer } from '../../components';
import { AppScreenProps } from '../../types';
import { COLORS, RADII, SPACING, TYPOGRAPHY } from '../../utils/theme';
import { VoiceCommandIntent, VoiceNavigationCallbacks } from './types';

interface PlannedVoiceAction {
  intent: VoiceCommandIntent;
  label: string;
  teluguExample: string;
  onPress: () => void;
}

/**
 * Placeholder screen for Member 3 (Telugu Voice Assistant).
 * Member 3 will integrate BHASHINI STT, Telugu TTS, and rule-based command matching here
 * using the shared VoiceNavigationCallbacks mapped directly to AppNavigator routes.
 */
export const VoiceAssistantScreen: React.FC<
  AppScreenProps<'VoiceAssistant'>
> = ({ navigation }) => {
  const [showHelp, setShowHelp] = useState(false);

  const callbacks: VoiceNavigationCallbacks = useMemo(
    () => ({
      onOpenBalance: () => navigation.navigate('Balance'),
      onOpenSendMoney: (params) => navigation.navigate('SendMoney', params),
      onOpenTransactionHistory: () => navigation.navigate('TransactionHistory'),
      onOpenProfile: () => navigation.navigate('Profile'),
      onOpenScanQR: () => navigation.navigate('ScanQR'),
      onOpenBusinessSummary: () => navigation.navigate('BusinessSummary'),
      onShowHelp: () => setShowHelp((prev) => !prev),
    }),
    [navigation]
  );

  const plannedCommands: PlannedVoiceAction[] = [
    {
      intent: 'CHECK_BALANCE',
      label: 'Check Balance',
      teluguExample: 'నా బ్యాలెన్స్ ఎంత?',
      onPress: callbacks.onOpenBalance,
    },
    {
      intent: 'SEND_MONEY',
      label: 'Send Money',
      teluguExample: 'డబ్బులు పంపాలి',
      onPress: () => callbacks.onOpenSendMoney(),
    },
    {
      intent: 'TRANSACTION_HISTORY',
      label: 'Transaction History',
      teluguExample: 'లావాదేవీల చరిత్ర చూపించు',
      onPress: callbacks.onOpenTransactionHistory,
    },
    {
      intent: 'OPEN_PROFILE',
      label: 'Open Profile',
      teluguExample: 'నా ప్రొఫైల్ చూపించు',
      onPress: callbacks.onOpenProfile,
    },
    {
      intent: 'SCAN_QR',
      label: 'Scan QR',
      teluguExample: 'క్యూఆర్ స్కాన్ చేయి',
      onPress: callbacks.onOpenScanQR,
    },
    {
      intent: 'BUSINESS_SUMMARY',
      label: 'Business Summary',
      teluguExample: 'వ్యాపార వివరాలు చూపించు',
      onPress: callbacks.onOpenBusinessSummary,
    },
    {
      intent: 'HELP',
      label: showHelp ? 'Hide Help' : 'Help',
      teluguExample: 'సహాయం కావాలి',
      onPress: callbacks.onShowHelp,
    },
  ];

  return (
    <ScreenContainer>
      <View style={styles.heroCard}>
        <View style={styles.micCircle}>
          <Ionicons name="mic" size={44} color={COLORS.textOnPrimary} />
        </View>
        <Text style={styles.title}>Telugu Voice Assistant</Text>
        <Text style={styles.subtitle}>
          Integration Ready for Member 3 (BHASHINI STT / TTS + Rule-Based Intent
          Matcher)
        </Text>
      </View>

      {showHelp ? (
        <View style={styles.helpCard}>
          <Text style={styles.helpTitle}>Voice Help (సహాయం)</Text>
          <Text style={styles.helpBody}>
            Tap any Telugu voice command target below to verify shared
            navigation. Member 3 will connect live microphone input and Telugu
            speech output to these callbacks.
          </Text>
        </View>
      ) : null}

      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Supported Voice Navigation Targets</Text>
        <Text style={styles.sectionHint}>
          Voice intents route directly through VoiceNavigationCallbacks without
          duplicating screens or navigation:
        </Text>

        {plannedCommands.map((cmd) => (
          <View key={cmd.intent} style={styles.commandRow}>
            <View style={styles.commandText}>
              <Text style={styles.commandIntent}>{cmd.intent}</Text>
              <Text style={styles.commandTelugu}>{cmd.teluguExample}</Text>
            </View>
            <PrimaryButton
              title={cmd.label}
              onPress={cmd.onPress}
              variant="outline"
              style={styles.targetBtn}
            />
          </View>
        ))}
      </View>

      <PrimaryButton
        title="Back to Home"
        iconName="home-outline"
        onPress={() => navigation.navigate('Home')}
        variant="primary"
      />
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  heroCard: {
    backgroundColor: COLORS.primaryLight,
    borderRadius: RADII.lg,
    padding: SPACING.lg,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.primary,
    marginBottom: SPACING.md,
  },
  micCircle: {
    width: 84,
    height: 84,
    borderRadius: RADII.full,
    backgroundColor: COLORS.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  title: {
    ...TYPOGRAPHY.heading,
    color: COLORS.primaryDark,
    textAlign: 'center',
  },
  subtitle: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: SPACING.xs,
  },
  helpCard: {
    backgroundColor: COLORS.secondaryLight,
    borderRadius: RADII.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.secondary,
    marginBottom: SPACING.md,
  },
  helpTitle: {
    ...TYPOGRAPHY.subheading,
    color: COLORS.secondaryDark,
    marginBottom: SPACING.xs,
  },
  helpBody: {
    ...TYPOGRAPHY.body,
    color: COLORS.secondaryDark,
  },
  sectionCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  sectionTitle: {
    ...TYPOGRAPHY.subheading,
    marginBottom: SPACING.xs,
  },
  sectionHint: {
    ...TYPOGRAPHY.caption,
    marginBottom: SPACING.md,
  },
  commandRow: {
    paddingVertical: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  commandText: {
    marginBottom: SPACING.xs,
  },
  commandIntent: {
    ...TYPOGRAPHY.caption,
    fontWeight: '700',
    color: COLORS.primary,
  },
  commandTelugu: {
    ...TYPOGRAPHY.body,
    color: COLORS.textPrimary,
  },
  targetBtn: {
    minHeight: 52,
    paddingVertical: SPACING.xs,
  },
});
