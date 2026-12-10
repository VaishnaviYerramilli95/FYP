import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { PrimaryButton, ScreenContainer } from '../../components';
import { AppScreenProps } from '../../types';
import { COLORS, RADII, SPACING, TYPOGRAPHY } from '../../utils/theme';
import { VoiceCommandIntent } from './types';

const PLANNED_COMMANDS: Array<{
  intent: VoiceCommandIntent;
  route: 'Balance' | 'SendMoney' | 'TransactionHistory' | 'Profile';
  label: string;
  teluguExample: string;
}> = [
  {
    intent: 'CHECK_BALANCE',
    route: 'Balance',
    label: 'Check Balance',
    teluguExample: 'నా బ్యాలెన్స్ ఎంత?',
  },
  {
    intent: 'SEND_MONEY',
    route: 'SendMoney',
    label: 'Send Money',
    teluguExample: 'డబ్బులు పంపాలి',
  },
  {
    intent: 'TRANSACTION_HISTORY',
    route: 'TransactionHistory',
    label: 'Transaction History',
    teluguExample: 'లావాదేవీల చరిత్ర చూపించు',
  },
  {
    intent: 'OPEN_PROFILE',
    route: 'Profile',
    label: 'Open Profile',
    teluguExample: 'నా ప్రొఫైల్ చూపించు',
  },
];

/**
 * Placeholder screen for Member 3 (Telugu Voice Assistant).
 * Member 3 will integrate BHASHINI STT, Telugu TTS, and rule-based command matching here.
 */
export const VoiceAssistantScreen: React.FC<
  AppScreenProps<'VoiceAssistant'>
> = ({ navigation }) => {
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

      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Supported Voice Navigation Targets</Text>
        <Text style={styles.sectionHint}>
          Voice intents will route directly to the shared screens below without
          duplicating navigation or API services:
        </Text>

        {PLANNED_COMMANDS.map((cmd) => (
          <View key={cmd.intent} style={styles.commandRow}>
            <View style={styles.commandText}>
              <Text style={styles.commandIntent}>{cmd.intent}</Text>
              <Text style={styles.commandTelugu}>{cmd.teluguExample}</Text>
            </View>
            <PrimaryButton
              title={cmd.label}
              onPress={() => navigation.navigate(cmd.route)}
              variant="outline"
              style={styles.smallBtn}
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
  smallBtn: {
    minHeight: 48,
    paddingVertical: SPACING.xs,
  },
});
