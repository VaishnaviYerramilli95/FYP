import React, { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  ErrorMessage,
  InputField,
  PrimaryButton,
  ScreenContainer,
  VoiceActionButton,
} from '../../components';
import { useLanguage } from '../../context/LanguageContext';
import { AppScreenProps } from '../../types';
import { COLORS, RADII, SPACING, TYPOGRAPHY } from '../../utils/theme';
import { formatCurrencyINR } from '../../utils/validation';
import { parsePaymentQrPayload } from './qrParser';
import { ParsedQrRecipient, QrPermissionStatus } from './types';

export const ScanQrScreen: React.FC<AppScreenProps<'ScanQR'>> = ({
  navigation,
}) => {
  const { t, speak } = useLanguage();
  const [permissionStatus, setPermissionStatus] =
    useState<QrPermissionStatus>('undetermined');
  const [payloadInput, setPayloadInput] = useState('');
  const [parseError, setParseError] = useState<string | null>(null);
  const [confirmedRecipient, setConfirmedRecipient] =
    useState<ParsedQrRecipient | null>(null);

  const handleRequestPermission = async () => {
    setParseError(null);
    if (
      Platform.OS === 'web' &&
      typeof navigator !== 'undefined' &&
      navigator.mediaDevices?.getUserMedia
    ) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        stream.getTracks().forEach((track) => track.stop());
        setPermissionStatus('granted');
        return;
      } catch {
        setPermissionStatus('denied');
        return;
      }
    }
    // Native camera scanner module will be mounted by Member 4; mark permission flow ready.
    setPermissionStatus('granted');
  };

  const handleValidateQr = (raw: string) => {
    setParseError(null);
    setConfirmedRecipient(null);
    const result = parsePaymentQrPayload(raw, t.qr.invalidQrError);
    if (!result.valid) {
      setParseError(result.reason);
      void speak(result.reason);
      return;
    }
    setConfirmedRecipient(result.recipient);
    const nameOrId =
      result.recipient.merchantName ||
      result.recipient.upiId ||
      result.recipient.phone ||
      '';
    void speak(`${t.qr.confirmedCardTitle}: ${nameOrId}`);
  };

  const handleProceedToSendMoney = () => {
    if (!confirmedRecipient) {
      return;
    }
    navigation.navigate('SendMoney', {
      recipientUpiId: confirmedRecipient.upiId,
      recipientPhone: confirmedRecipient.phone,
      recipientEmail: confirmedRecipient.email,
      recipientName: confirmedRecipient.merchantName,
      presetAmount: confirmedRecipient.presetAmount,
      note: confirmedRecipient.note,
    });
  };

  const permissionLabel =
    permissionStatus === 'granted'
      ? t.qr.permissionGranted
      : permissionStatus === 'denied'
        ? t.qr.permissionDenied
        : t.qr.permissionUndetermined;

  return (
    <ScreenContainer>
      <View style={styles.card}>
        <View style={styles.iconBox}>
          <Ionicons name="qr-code-outline" size={60} color={COLORS.primary} />
        </View>
        <Text style={styles.title}>{t.qr.screenTitle}</Text>
        <Text style={styles.description}>{t.qr.description}</Text>

        <VoiceActionButton
          mode="speak"
          label={t.qr.readInstructionsAloud}
          textToSpeak={t.qr.description}
          style={styles.buttonGap}
        />

        {/* Camera Permission Status & Scanner Slot for Member 4 */}
        <View style={styles.permissionBox}>
          <Text style={styles.sectionTitle}>{t.qr.permissionTitle}</Text>
          <Text style={styles.permissionStatus}>{permissionLabel}</Text>
          {permissionStatus !== 'granted' ? (
            <PrimaryButton
              title={t.qr.requestPermissionBtn}
              iconName="camera-outline"
              onPress={() => void handleRequestPermission()}
              variant="primary"
              style={styles.buttonGap}
            />
          ) : (
            <View style={styles.scannerSlot}>
              <Ionicons name="scan-outline" size={36} color={COLORS.secondaryDark} />
              <Text style={styles.scannerSlotText}>
                {t.qr.scannerPlaceholderNote}
              </Text>
            </View>
          )}
        </View>

        {/* QR Payload Parser & Rejection Tester */}
        <InputField
          label={t.qr.testPayloadLabel}
          placeholder={t.qr.testPayloadPlaceholder}
          value={payloadInput}
          onChangeText={(val) => {
            setPayloadInput(val);
            if (parseError) setParseError(null);
          }}
          autoCapitalize="none"
          leftIcon="qr-code-outline"
        />

        <PrimaryButton
          title={t.qr.parseQrButton}
          iconName="checkmark-circle-outline"
          onPress={() => handleValidateQr(payloadInput)}
          variant="secondary"
          style={styles.buttonGap}
        />

        <View style={styles.sampleRow}>
          <PrimaryButton
            title={t.qr.sampleValidBtn}
            onPress={() => {
              const sample = 'upi://pay?pa=kirana@swarpay&pn=Kirana%20Store&am=150&tn=Groceries';
              setPayloadInput(sample);
              handleValidateQr(sample);
            }}
            variant="outline"
            style={styles.sampleBtn}
          />
          <PrimaryButton
            title={t.qr.sampleInvalidBtn}
            onPress={() => {
              const bad = 'https://example.com/not-a-upi-qr';
              setPayloadInput(bad);
              handleValidateQr(bad);
            }}
            variant="outline"
            style={styles.sampleBtn}
          />
        </View>

        <ErrorMessage message={parseError} variant="error" />

        {confirmedRecipient ? (
          <View style={styles.confirmCard}>
            <Text style={styles.confirmTitle}>{t.qr.confirmedCardTitle}</Text>
            {confirmedRecipient.merchantName ? (
              <Text style={styles.confirmRow}>
                {t.qr.merchantLabel}: {confirmedRecipient.merchantName}
              </Text>
            ) : null}
            {confirmedRecipient.upiId ? (
              <Text style={styles.confirmRow}>
                {t.qr.upiLabel}: {confirmedRecipient.upiId}
              </Text>
            ) : null}
            {confirmedRecipient.phone ? (
              <Text style={styles.confirmRow}>
                {t.qr.phoneLabel}: {confirmedRecipient.phone}
              </Text>
            ) : null}
            {confirmedRecipient.presetAmount ? (
              <Text style={styles.confirmRow}>
                {t.qr.presetAmountLabel}:{' '}
                {formatCurrencyINR(confirmedRecipient.presetAmount)}
              </Text>
            ) : null}
            <PrimaryButton
              title={t.qr.confirmAndProceed}
              iconName="send-outline"
              onPress={handleProceedToSendMoney}
              variant="secondary"
              style={styles.proceedBtn}
            />
          </View>
        ) : null}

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
          variant="primary"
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
    width: 100,
    height: 100,
    borderRadius: RADII.lg,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  title: {
    ...TYPOGRAPHY.heading,
    textAlign: 'center',
    marginBottom: SPACING.xs,
  },
  description: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: SPACING.md,
  },
  permissionBox: {
    backgroundColor: COLORS.primaryLight,
    borderRadius: RADII.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.primary,
    marginBottom: SPACING.md,
  },
  sectionTitle: {
    ...TYPOGRAPHY.subheading,
    fontSize: 16,
    color: COLORS.primaryDark,
    marginBottom: 4,
  },
  permissionStatus: {
    ...TYPOGRAPHY.caption,
    color: COLORS.primaryDark,
    marginBottom: SPACING.sm,
  },
  scannerSlot: {
    backgroundColor: COLORS.secondaryLight,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.secondary,
    padding: SPACING.md,
    alignItems: 'center',
    gap: SPACING.xs,
  },
  scannerSlotText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.secondaryDark,
    textAlign: 'center',
  },
  sampleRow: {
    flexDirection: 'row',
    gap: SPACING.xs,
    marginBottom: SPACING.md,
  },
  sampleBtn: {
    flex: 1,
    minHeight: 46,
    paddingHorizontal: SPACING.xs,
  },
  confirmCard: {
    backgroundColor: COLORS.secondaryLight,
    borderRadius: RADII.md,
    padding: SPACING.md,
    borderWidth: 1.5,
    borderColor: COLORS.secondary,
    marginBottom: SPACING.md,
  },
  confirmTitle: {
    ...TYPOGRAPHY.subheading,
    color: COLORS.secondaryDark,
    marginBottom: SPACING.xs,
  },
  confirmRow: {
    ...TYPOGRAPHY.body,
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  proceedBtn: {
    marginTop: SPACING.sm,
  },
  contractBox: {
    backgroundColor: COLORS.background,
    borderRadius: RADII.md,
    padding: SPACING.md,
    marginBottom: SPACING.md,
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
