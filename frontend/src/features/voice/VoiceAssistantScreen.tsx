import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  PrimaryButton,
  ScreenContainer,
  VoiceActionButton,
} from '../../components';
import { useBankAccounts } from '../../context/BankAccountContext';
import { useLanguage } from '../../context/LanguageContext';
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
 * Placeholder screen for Member 3 (Telugu & English Voice Assistant).
 */
export const VoiceAssistantScreen: React.FC<
  AppScreenProps<'VoiceAssistant'>
> = ({ navigation }) => {
  const { t } = useLanguage();
  const { activeAccount } = useBankAccounts();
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
      label: t.navigation.balance,
      teluguExample: 'నా బ్యాలెన్స్ ఎంత?',
      onPress: callbacks.onOpenBalance,
    },
    {
      intent: 'SEND_MONEY',
      label: t.navigation.sendMoney,
      teluguExample: 'డబ్బులు పంపాలి',
      onPress: () => callbacks.onOpenSendMoney(),
    },
    {
      intent: 'TRANSACTION_HISTORY',
      label: t.navigation.history,
      teluguExample: 'లావాదేవీల చరిత్ర చూపించు',
      onPress: callbacks.onOpenTransactionHistory,
    },
    {
      intent: 'OPEN_PROFILE',
      label: t.navigation.profile,
      teluguExample: 'నా ప్రొఫైల్ చూపించు',
      onPress: callbacks.onOpenProfile,
    },
    {
      intent: 'SCAN_QR',
      label: t.navigation.scanQr,
      teluguExample: 'క్యూఆర్ స్కాన్ చేయి',
      onPress: callbacks.onOpenScanQR,
    },
    ...(activeAccount?.accountType === 'business'
      ? [
          {
            intent: 'BUSINESS_SUMMARY' as const,
            label: t.navigation.businessSummary,
            teluguExample: 'వ్యాపార వివరాలు చూపించు',
            onPress: callbacks.onOpenBusinessSummary,
          },
        ]
      : []),
    {
      intent: 'HELP',
      label: t.navigation.help,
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
        <Text style={styles.title}>{t.voice.screenTitle}</Text>
        <Text style={styles.subtitle}>{t.voice.subtitle}</Text>

        <VoiceActionButton
          mode="speak"
          label={t.voice.speakCommandsButton}
          textToSpeak={t.home.homeVoiceSummary}
          style={styles.voiceBtn}
        />
      </View>

      {showHelp ? (
        <View style={styles.helpCard}>
          <Text style={styles.helpTitle}>{t.voice.helpTitle}</Text>
          <Text style={styles.helpBody}>{t.voice.helpBody}</Text>
        </View>
      ) : null}

      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>{t.voice.targetsTitle}</Text>
        <Text style={styles.sectionHint}>{t.voice.targetsHint}</Text>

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
        title={t.common.backToHome}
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
    marginBottom: SPACING.md,
  },
  voiceBtn: {
    width: '100%',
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
