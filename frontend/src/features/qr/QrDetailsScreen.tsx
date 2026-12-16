import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  PrimaryButton,
  ScreenContainer,
  VoiceActionButton,
} from '../../components';
import { useLanguage } from '../../context/LanguageContext';
import {
  formatPhoneNumberForSpeech,
  formatUpiHandleForSpeech,
} from '../../services/speech';
import { AppScreenProps } from '../../types';
import { COLORS, RADII, SPACING, TYPOGRAPHY } from '../../utils/theme';

export const QrDetailsScreen: React.FC<AppScreenProps<'QrDetails'>> = ({
  navigation,
  route,
}) => {
  const { recipient } = route.params;
  const { language, t } = useLanguage();

  const payeeName = (recipient.merchantName || '').trim();
  const upiDisplay = (recipient.upiId || recipient.phone || '').trim();

  const speechSummary = useMemo(() => {
    const spokenHandle = recipient.upiId
      ? formatUpiHandleForSpeech(recipient.upiId, language)
      : recipient.phone
        ? formatPhoneNumberForSpeech(recipient.phone, language).replace(/\.$/, '')
        : upiDisplay;
    if (payeeName) {
      return `${t.qr.payeeNameLabel}: ${payeeName}. ${t.qr.upiLabel}: ${spokenHandle}.`;
    }
    return `${t.qr.upiLabel}: ${spokenHandle}.`;
  }, [language, payeeName, recipient.phone, recipient.upiId, t.qr.payeeNameLabel, t.qr.upiLabel, upiDisplay]);

  const handleSendMoney = () => {
    navigation.navigate('SendMoney', {
      recipientUpiId: recipient.upiId,
      recipientPhone: recipient.phone,
      recipientName: recipient.merchantName,
      presetAmount: recipient.presetAmount,
      note: recipient.note,
    });
  };

  return (
    <ScreenContainer>
      <View style={styles.heroCard}>
        <View style={styles.statusBadge}>
          <Ionicons
            name="checkmark-circle"
            size={20}
            color={COLORS.secondaryDark}
          />
          <Text style={styles.statusBadgeText}>{t.qr.statusValidBadge}</Text>
        </View>
        <Text style={styles.title}>{t.qr.detailsScreenTitle}</Text>

        <View style={styles.highlightBox}>
          {payeeName ? (
            <Text style={styles.highlightName}>{payeeName}</Text>
          ) : null}
          <Text style={styles.highlightUpi}>{upiDisplay}</Text>
        </View>
      </View>

      <View style={styles.detailsCard}>
        {payeeName ? (
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>{t.qr.payeeNameLabel}</Text>
            <Text style={styles.detailValue}>{payeeName}</Text>
          </View>
        ) : null}

        <View style={[styles.detailRow, styles.detailRowLast]}>
          <Text style={styles.detailLabel}>{t.qr.upiLabel}</Text>
          <Text style={styles.detailValue}>{upiDisplay}</Text>
        </View>
      </View>

      <VoiceActionButton
        mode="speak"
        label={t.qr.readDetailsAloud}
        textToSpeak={speechSummary}
        style={styles.buttonGap}
      />

      <PrimaryButton
        title={t.qr.confirmAndProceed}
        iconName="send-outline"
        onPress={handleSendMoney}
        variant="secondary"
      />
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  heroCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
    alignItems: 'center',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.secondaryLight,
    borderRadius: RADII.full,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    marginBottom: SPACING.sm,
  },
  statusBadgeText: {
    ...TYPOGRAPHY.caption,
    fontWeight: '700',
    color: COLORS.secondaryDark,
  },
  title: {
    ...TYPOGRAPHY.heading,
    textAlign: 'center',
    marginBottom: SPACING.md,
  },
  highlightBox: {
    width: '100%',
    backgroundColor: COLORS.primaryLight,
    borderRadius: RADII.md,
    padding: SPACING.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  highlightName: {
    ...TYPOGRAPHY.heading,
    color: COLORS.primaryDark,
    textAlign: 'center',
    marginBottom: 4,
  },
  highlightUpi: {
    ...TYPOGRAPHY.subheading,
    color: COLORS.primary,
    textAlign: 'center',
  },
  detailsCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: SPACING.sm,
  },
  detailRowLast: {
    borderBottomWidth: 0,
  },
  detailLabel: {
    ...TYPOGRAPHY.caption,
    fontSize: 15,
    flexShrink: 0,
  },
  detailValue: {
    ...TYPOGRAPHY.body,
    fontWeight: '600',
    textAlign: 'right',
    flex: 1,
  },
  buttonGap: {
    marginBottom: SPACING.sm,
  },
});
