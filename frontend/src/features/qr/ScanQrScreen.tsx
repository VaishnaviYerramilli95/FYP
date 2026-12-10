import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  PrimaryButton,
  ScreenContainer,
  VoiceActionButton,
} from '../../components';
import { useLanguage } from '../../context/LanguageContext';
import { AppScreenProps } from '../../types';
import { COLORS, RADII, SPACING, TYPOGRAPHY } from '../../utils/theme';

/**
 * Placeholder screen for Member 4 (QR Scanning & Simulated QR Payment).
 */
export const ScanQrScreen: React.FC<AppScreenProps<'ScanQR'>> = ({
  navigation,
}) => {
  const { t } = useLanguage();

  return (
    <ScreenContainer>
      <View style={styles.card}>
        <View style={styles.iconBox}>
          <Ionicons name="qr-code-outline" size={64} color={COLORS.primary} />
        </View>
        <Text style={styles.title}>{t.qr.screenTitle}</Text>
        <Text style={styles.description}>{t.qr.description}</Text>

        <VoiceActionButton
          mode="speak"
          label={t.qr.readInstructionsAloud}
          textToSpeak={t.qr.description}
          style={styles.buttonGap}
        />

        <View style={styles.contractBox}>
          <Text style={styles.contractTitle}>{t.qr.contractTitle}</Text>
          <Text style={styles.contractItem}>{t.qr.step1}</Text>
          <Text style={styles.contractItem}>{t.qr.step2}</Text>
          <Text style={styles.contractItem}>{t.qr.step3}</Text>
          <Text style={styles.contractItem}>{t.qr.step4}</Text>
        </View>

        <PrimaryButton
          title={t.qr.goToSendMoney}
          iconName="send-outline"
          onPress={() => navigation.navigate('SendMoney')}
          variant="secondary"
          style={styles.buttonGap}
        />

        <PrimaryButton
          title={t.common.backToHome}
          iconName="home-outline"
          onPress={() => navigation.navigate('Home')}
          variant="outline"
        />
      </View>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  iconBox: {
    alignSelf: 'center',
    width: 112,
    height: 112,
    borderRadius: RADII.lg,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  title: {
    ...TYPOGRAPHY.heading,
    textAlign: 'center',
    marginBottom: SPACING.sm,
  },
  description: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: SPACING.md,
  },
  contractBox: {
    backgroundColor: COLORS.background,
    borderRadius: RADII.md,
    padding: SPACING.md,
    marginBottom: SPACING.lg,
  },
  contractTitle: {
    ...TYPOGRAPHY.subheading,
    fontSize: 16,
    marginBottom: SPACING.xs,
  },
  contractItem: {
    ...TYPOGRAPHY.caption,
    marginBottom: 6,
  },
  buttonGap: {
    marginBottom: SPACING.sm,
  },
});
