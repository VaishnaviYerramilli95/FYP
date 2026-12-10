import React, { useState } from 'react';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  ErrorMessage,
  InputField,
  LoadingIndicator,
  PrimaryButton,
  ScreenContainer,
  VoiceActionButton,
} from '../../components';
import { useAuth } from '../../context/AuthContext';
import {
  generateSimulatedAccountNumber,
  useBankAccounts,
} from '../../context/BankAccountContext';
import { useLanguage } from '../../context/LanguageContext';
import {
  parseSpokenMobileNumber,
  parseSpokenNameOrText,
  parseSpokenUpiId,
} from '../../features/voice/fieldParsers';
import { AccountType, AuthScreenProps } from '../../types';
import { COLORS, RADII, SPACING, TYPOGRAPHY } from '../../utils/theme';
import {
  normalizeDigits,
  validateConfirmPin,
  validateFullName,
  validateMobileNumber,
  validatePin,
} from '../../utils/validation';

export const RegisterScreen: React.FC<AuthScreenProps<'Register'>> = ({
  navigation,
}) => {
  const { registerWithMobilePin, activateRegisteredSession } = useAuth();
  const { addAccount } = useBankAccounts();
  const { t, speak } = useLanguage();

  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');

  const [accountName, setAccountName] = useState('');
  const [accountType, setAccountType] = useState<AccountType>('personal');
  const [simulatedAccNumber, setSimulatedAccNumber] = useState('');
  const [mockUpiId, setMockUpiId] = useState('');

  const [nameError, setNameError] = useState<string | null>(null);
  const [mobileError, setMobileError] = useState<string | null>(null);
  const [pinError, setPinError] = useState<string | null>(null);
  const [confirmPinError, setConfirmPinError] = useState<string | null>(null);
  const [accountNameError, setAccountNameError] = useState<string | null>(null);
  const [simulatedAccError, setSimulatedAccError] = useState<string | null>(
    null
  );
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  const handleGenerateAccount = () => {
    const generated = generateSimulatedAccountNumber();
    setSimulatedAccNumber(generated);
    setSimulatedAccError(null);
    if (!mockUpiId && mobile.length === 10) {
      setMockUpiId(`${mobile}@swarpay`);
    }
  };

  const handleRegister = async () => {
    if (submitting) {
      return;
    }

    const nextNameError = validateFullName(fullName, t.validation);
    const nextMobileError = validateMobileNumber(mobile, t.validation);
    const nextPinError = validatePin(pin, t.validation);
    const nextConfirmPinError = validateConfirmPin(
      pin,
      confirmPin,
      t.validation
    );
    const nextAccountNameError = !accountName.trim()
      ? t.validation.accountNameRequired
      : null;
    const digitsAcc = normalizeDigits(simulatedAccNumber);
    const nextSimAccError =
      digitsAcc.length < 4 ? t.validation.simulatedAccRequired : null;

    setNameError(nextNameError);
    setMobileError(nextMobileError);
    setPinError(nextPinError);
    setConfirmPinError(nextConfirmPinError);
    setAccountNameError(nextAccountNameError);
    setSimulatedAccError(nextSimAccError);
    setFormError(null);

    if (
      nextNameError ||
      nextMobileError ||
      nextPinError ||
      nextConfirmPinError ||
      nextAccountNameError ||
      nextSimAccError
    ) {
      return;
    }

    setSubmitting(true);
    try {
      const initialAccount = {
        displayName: accountName.trim(),
        accountType,
        rawAccountNumber: digitsAcc,
        upiId: mockUpiId.trim() || undefined,
      };

      const result = await registerWithMobilePin({
        full_name: fullName.trim(),
        phone: mobile,
        pin,
        initialAccount,
      });

      // Never retain PIN in component state after submission.
      setPin('');
      setConfirmPin('');

      if (!result.success) {
        setFormError(
          result.errorMessage || t.auth.registerFailedError
        );
        return;
      }

      await addAccount(initialAccount, result.ownerKey);
      setShowSuccessModal(true);
      void speak(t.auth.registerSuccessSpeech);
    } finally {
      setSubmitting(false);
    }
  };

  const handleContinueToTutorial = () => {
    setShowSuccessModal(false);
    activateRegisteredSession();
  };

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <Text style={styles.title}>{t.auth.registerTitle}</Text>
        <Text style={styles.subtitle}>{t.auth.registerSubtitle}</Text>
      </View>

      <VoiceActionButton
        mode="speak"
        label={t.common.listenInstructions}
        textToSpeak={t.auth.registerVoicePrompt}
        style={styles.voiceGap}
      />

      <View style={styles.card}>
        <ErrorMessage message={formError} variant="error" />

        <InputField
          label={t.auth.fullNameLabel}
          placeholder={t.auth.fullNamePlaceholder}
          value={fullName}
          onChangeText={(text) => {
            setFullName(text);
            if (nameError) setNameError(null);
            if (formError) setFormError(null);
          }}
          leftIcon="person-outline"
          error={nameError}
          editable={!submitting}
          speakOnBlur
          enableVoiceInput
          voiceParser={(transcript) => {
            const parsed = parseSpokenNameOrText(transcript);
            return parsed
              ? { value: parsed }
              : { error: t.validation.fullNameRequired };
          }}
          onVoiceValue={(val) => {
            setFullName(val);
            if (nameError) setNameError(null);
            if (formError) setFormError(null);
          }}
        />

        <InputField
          label={t.auth.mobileLabel}
          placeholder={t.auth.mobilePlaceholder}
          value={mobile}
          onChangeText={(text) => {
            setMobile(normalizeDigits(text).slice(0, 10));
            if (mobileError) setMobileError(null);
            if (formError) setFormError(null);
          }}
          keyboardType="phone-pad"
          maxLength={10}
          leftIcon="call-outline"
          error={mobileError}
          editable={!submitting}
          speakOnBlur
          enableVoiceInput
          voiceParser={(transcript) => {
            const parsed = parseSpokenMobileNumber(transcript);
            if (!parsed) {
              return { error: t.validation.mobileInvalidIndian };
            }
            return {
              value: parsed,
              readback: `${t.auth.mobileLabel}: ${parsed.split('').join(' ')}`,
            };
          }}
          onVoiceValue={(val) => {
            setMobile(val);
            if (mobileError) setMobileError(null);
            if (formError) setFormError(null);
          }}
          formatReadback={(val) => `${t.auth.mobileLabel}: ${val.split('').join(' ')}`}
        />

        <InputField
          label={t.auth.createPinLabel}
          placeholder={t.auth.createPinPlaceholder}
          value={pin}
          onChangeText={(text) => {
            setPin(normalizeDigits(text).slice(0, 6));
            if (pinError) setPinError(null);
            if (formError) setFormError(null);
          }}
          keyboardType="number-pad"
          maxLength={6}
          leftIcon="lock-closed-outline"
          isSecret
          error={pinError}
          editable={!submitting}
        />

        <InputField
          label={t.auth.confirmPinLabel}
          placeholder={t.auth.confirmPinPlaceholder}
          value={confirmPin}
          onChangeText={(text) => {
            setConfirmPin(normalizeDigits(text).slice(0, 6));
            if (confirmPinError) setConfirmPinError(null);
            if (formError) setFormError(null);
          }}
          keyboardType="number-pad"
          maxLength={6}
          leftIcon="shield-checkmark-outline"
          isSecret
          error={confirmPinError}
          editable={!submitting}
        />

        <View style={styles.accountSection}>
          <Text style={styles.sectionTitle}>
            {t.auth.initialAccountSectionTitle}
          </Text>
          <Text style={styles.sectionHint}>
            {t.auth.initialAccountSectionHint}
          </Text>

          <InputField
            label={t.auth.accountNameLabel}
            placeholder={t.auth.accountNamePlaceholder}
            value={accountName}
            onChangeText={(text) => {
              setAccountName(text);
              if (accountNameError) setAccountNameError(null);
            }}
            leftIcon="business-outline"
            error={accountNameError}
            editable={!submitting}
            speakOnBlur
            enableVoiceInput
            voiceParser={(transcript) => {
              const parsed = parseSpokenNameOrText(transcript);
              return parsed
                ? { value: parsed }
                : { error: t.validation.accountNameRequired };
            }}
            onVoiceValue={(val) => {
              setAccountName(val);
              if (accountNameError) setAccountNameError(null);
            }}
          />

          <Text style={styles.typeLabel}>{t.auth.accountTypeLabel}</Text>
          <View style={styles.typeRow}>
            <TouchableOpacity
              onPress={() => setAccountType('personal')}
              accessibilityRole="button"
              style={[
                styles.typeOption,
                accountType === 'personal' ? styles.typeOptionActive : null,
              ]}
            >
              <Ionicons
                name="person-outline"
                size={20}
                color={
                  accountType === 'personal'
                    ? COLORS.textOnPrimary
                    : COLORS.primary
                }
              />
              <Text
                style={[
                  styles.typeOptionText,
                  accountType === 'personal'
                    ? styles.typeOptionTextActive
                    : null,
                ]}
              >
                {t.common.personal}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setAccountType('business')}
              accessibilityRole="button"
              style={[
                styles.typeOption,
                accountType === 'business' ? styles.typeOptionActive : null,
              ]}
            >
              <Ionicons
                name="storefront-outline"
                size={20}
                color={
                  accountType === 'business'
                    ? COLORS.textOnPrimary
                    : COLORS.primary
                }
              />
              <Text
                style={[
                  styles.typeOptionText,
                  accountType === 'business'
                    ? styles.typeOptionTextActive
                    : null,
                ]}
              >
                {t.common.business}
              </Text>
            </TouchableOpacity>
          </View>

          <InputField
            label={t.auth.simulatedAccNumberLabel}
            placeholder={t.auth.simulatedAccNumberPlaceholder}
            value={simulatedAccNumber}
            onChangeText={(text) => {
              setSimulatedAccNumber(normalizeDigits(text).slice(0, 12));
              if (simulatedAccError) setSimulatedAccError(null);
            }}
            keyboardType="number-pad"
            maxLength={12}
            leftIcon="card-outline"
            error={simulatedAccError}
            editable={!submitting}
          />

          <PrimaryButton
            title={t.auth.generateDemoAccountBtn}
            iconName="sparkles-outline"
            onPress={handleGenerateAccount}
            variant="outline"
            style={styles.generateBtn}
            disabled={submitting}
          />

          <InputField
            label={t.auth.mockUpiLabel}
            placeholder={t.auth.mockUpiPlaceholder}
            value={mockUpiId}
            onChangeText={setMockUpiId}
            autoCapitalize="none"
            leftIcon="at-outline"
            editable={!submitting}
            speakOnBlur
            enableVoiceInput
            voiceParser={(transcript) => {
              const parsed = parseSpokenUpiId(transcript);
              return parsed ? { value: parsed } : { error: t.validation.invalidUpi };
            }}
            onVoiceValue={setMockUpiId}
          />
        </View>

        {submitting ? (
          <LoadingIndicator message={t.auth.creatingAccount} />
        ) : (
          <PrimaryButton
            title={t.auth.registerButton}
            iconName="person-add-outline"
            onPress={() => void handleRegister()}
            variant="secondary"
          />
        )}

        <TouchableOpacity
          style={styles.loginLink}
          onPress={() => navigation.navigate('Login')}
          disabled={submitting}
          accessibilityRole="button"
        >
          <Text style={styles.loginLinkText}>
            {t.auth.existingUserLinkPrefix}{' '}
            <Text style={styles.loginLinkBold}>
              {t.auth.existingUserLinkAction}
            </Text>
          </Text>
        </TouchableOpacity>
      </View>

      <Modal visible={showSuccessModal} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Ionicons
              name="checkmark-circle"
              size={56}
              color={COLORS.secondary}
            />
            <Text style={styles.modalTitle}>{t.auth.registerSuccessTitle}</Text>
            <Text style={styles.modalBody}>{t.auth.registerSuccessMessage}</Text>
            <PrimaryButton
              title={t.auth.continueToTutorial}
              iconName="school-outline"
              onPress={handleContinueToTutorial}
              variant="secondary"
              style={styles.modalBtn}
            />
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  header: {
    marginBottom: SPACING.sm,
  },
  title: {
    ...TYPOGRAPHY.title,
    color: COLORS.primary,
  },
  subtitle: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
  },
  voiceGap: {
    marginBottom: SPACING.md,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  accountSection: {
    marginTop: SPACING.sm,
    marginBottom: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADII.md,
    backgroundColor: COLORS.primaryLight,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  sectionTitle: {
    ...TYPOGRAPHY.subheading,
    color: COLORS.primaryDark,
    marginBottom: 4,
  },
  sectionHint: {
    ...TYPOGRAPHY.caption,
    color: COLORS.primaryDark,
    marginBottom: SPACING.md,
  },
  typeLabel: {
    ...TYPOGRAPHY.subheading,
    fontSize: 16,
    marginBottom: SPACING.xs,
  },
  typeRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  typeOption: {
    flex: 1,
    minHeight: 52,
    borderRadius: RADII.md,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.surface,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.xs,
  },
  typeOptionActive: {
    backgroundColor: COLORS.primary,
  },
  typeOptionText: {
    ...TYPOGRAPHY.subheading,
    fontSize: 16,
    color: COLORS.primary,
  },
  typeOptionTextActive: {
    color: COLORS.textOnPrimary,
  },
  generateBtn: {
    marginBottom: SPACING.md,
  },
  loginLink: {
    marginTop: SPACING.lg,
    alignItems: 'center',
    paddingVertical: SPACING.sm,
  },
  loginLinkText: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
  },
  loginLinkBold: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'center',
    padding: SPACING.lg,
  },
  modalCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: SPACING.lg,
    alignItems: 'center',
  },
  modalTitle: {
    ...TYPOGRAPHY.heading,
    marginTop: SPACING.sm,
    textAlign: 'center',
  },
  modalBody: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginVertical: SPACING.md,
  },
  modalBtn: {
    width: '100%',
  },
});
