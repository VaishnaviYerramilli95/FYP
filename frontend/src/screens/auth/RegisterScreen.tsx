import React, { useRef, useState } from 'react';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  BankLogo,
  BankPickerModal,
  ErrorMessage,
  InputField,
  LoadingIndicator,
  PrimaryButton,
  ScreenContainer,
  VoiceActionButton,
} from '../../components';
import { IndianBankDefinition } from '../../constants/banks';
import { useAuth } from '../../context/AuthContext';
import { useBankAccounts } from '../../context/BankAccountContext';
import { useLanguage } from '../../context/LanguageContext';
import {
  parseSpokenMobileNumber,
  parseSpokenNameOrText,
  parseSpokenUpiId,
} from '../../features/voice/fieldParsers';
import { AccountType, AuthScreenProps } from '../../types';
import { COLORS, RADII, SPACING, TYPOGRAPHY } from '../../utils/theme';
import {
  buildAccountNumberVoiceConfirmation,
  normalizeDigits,
  validateConfirmPin,
  validateFullName,
  validateMobileNumber,
  validatePin,
  validateUpiId,
} from '../../utils/validation';

export const RegisterScreen: React.FC<AuthScreenProps<'Register'>> = ({
  navigation,
}) => {
  const { registerWithMobilePin, activateRegisteredSession } = useAuth();
  const { refreshAccounts } = useBankAccounts();
  const { language, t, speak } = useLanguage();

  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');

  const [selectedBank, setSelectedBank] = useState<IndianBankDefinition | null>(
    null
  );
  const [customBankName, setCustomBankName] = useState('');
  const [showBankPicker, setShowBankPicker] = useState(false);
  const [accountHolderName, setAccountHolderName] = useState('');
  const [holderEditedManually, setHolderEditedManually] = useState(false);
  const [accountType, setAccountType] = useState<AccountType>('savings');
  const [simulatedAccNumber, setSimulatedAccNumber] = useState('');
  const [mockUpiId, setMockUpiId] = useState('');

  const [nameError, setNameError] = useState<string | null>(null);
  const [mobileError, setMobileError] = useState<string | null>(null);
  const [pinError, setPinError] = useState<string | null>(null);
  const [confirmPinError, setConfirmPinError] = useState<string | null>(null);
  const [bankError, setBankError] = useState<string | null>(null);
  const [holderError, setHolderError] = useState<string | null>(null);
  const [simulatedAccError, setSimulatedAccError] = useState<string | null>(
    null
  );
  const [formError, setFormError] = useState<string | null>(null);
  const [upiError, setUpiError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const lastSpokenAccDigitsRef = useRef<string>('');

  const speakAccountLastFour = (raw: string, force = false) => {
    const digits = normalizeDigits(raw);
    if (digits.length < 4) {
      return;
    }
    if (!force && lastSpokenAccDigitsRef.current === digits) {
      return;
    }
    const msg = buildAccountNumberVoiceConfirmation(digits, language);
    if (msg) {
      lastSpokenAccDigitsRef.current = digits;
      void speak(msg);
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
    const resolvedBankName = selectedBank
      ? selectedBank.id === 'other'
        ? customBankName.trim()
        : selectedBank.name
      : '';
    const resolvedHolder = accountHolderName.trim() || fullName.trim();
    const nextBankError = !resolvedBankName
      ? t.accounts.bankNameRequired
      : null;
    const nextHolderError = !resolvedHolder
      ? t.accounts.accountHolderRequired
      : null;
    const digitsAcc = normalizeDigits(simulatedAccNumber);
    const nextSimAccError =
      digitsAcc.length < 4 ? t.validation.simulatedAccRequired : null;
    const nextUpiError = mockUpiId.trim()
      ? validateUpiId(mockUpiId.trim(), t.validation)
      : null;

    setNameError(nextNameError);
    setMobileError(nextMobileError);
    setPinError(nextPinError);
    setConfirmPinError(nextConfirmPinError);
    setBankError(nextBankError);
    setHolderError(nextHolderError);
    setSimulatedAccError(nextSimAccError);
    setUpiError(nextUpiError);
    setFormError(null);

    if (
      nextNameError ||
      nextMobileError ||
      nextPinError ||
      nextConfirmPinError ||
      nextBankError ||
      nextHolderError ||
      nextSimAccError ||
      nextUpiError
    ) {
      return;
    }

    setSubmitting(true);
    try {
      const initialAccount = {
        displayName: resolvedBankName,
        bankId: selectedBank?.id || 'other',
        bankName: resolvedBankName,
        accountHolderName: resolvedHolder,
        accountType,
        rawAccountNumber: digitsAcc,
        upiId: mockUpiId.trim() || undefined,
      };

      const result = await registerWithMobilePin({
        full_name: fullName.trim(),
        phone: mobile,
        pin,
        confirm_pin: confirmPin,
        preferred_language: language,
        initialAccount,
      });

      setPin('');
      setConfirmPin('');

      if (!result.success) {
        setFormError(
          result.errorMessage || t.auth.registerFailedError
        );
        return;
      }

      await refreshAccounts();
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
            if (!holderEditedManually) {
              setAccountHolderName(text);
            }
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
            if (!holderEditedManually) {
              setAccountHolderName(val);
            }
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

          <Text style={styles.typeLabel}>{t.accounts.selectBankLabel}</Text>
          <TouchableOpacity
            onPress={() => setShowBankPicker(true)}
            disabled={submitting}
            accessibilityRole="button"
            style={[styles.bankSelector, bankError ? styles.bankSelectorError : null]}
          >
            {selectedBank ? (
              <View style={styles.bankSelectorRow}>
                <BankLogo
                  bankId={selectedBank.id}
                  bankName={selectedBank.name}
                  size={34}
                />
                <Text style={styles.bankSelectorValue}>{selectedBank.name}</Text>
              </View>
            ) : (
              <View style={styles.bankSelectorRow}>
                <Ionicons name="business-outline" size={22} color={COLORS.primary} />
                <Text style={styles.bankSelectorPlaceholder}>
                  {t.accounts.selectBankPlaceholder}
                </Text>
              </View>
            )}
            <Ionicons name="chevron-down" size={20} color={COLORS.textSecondary} />
          </TouchableOpacity>
          {bankError && selectedBank?.id !== 'other' ? (
            <Text style={styles.inlineError}>{bankError}</Text>
          ) : null}

          {selectedBank?.id === 'other' ? (
            <InputField
              label={t.accounts.customBankNameLabel}
              placeholder={t.accounts.customBankNamePlaceholder}
              value={customBankName}
              onChangeText={(text) => {
                setCustomBankName(text);
                if (bankError) setBankError(null);
              }}
              leftIcon="business-outline"
              error={bankError}
              editable={!submitting}
            />
          ) : null}

          <InputField
            label={t.accounts.accountHolderLabel}
            placeholder={t.accounts.accountHolderPlaceholder}
            value={accountHolderName}
            onChangeText={(text) => {
              setHolderEditedManually(true);
              setAccountHolderName(text);
              if (holderError) setHolderError(null);
            }}
            leftIcon="person-outline"
            error={holderError}
            editable={!submitting}
            speakOnBlur
            enableVoiceInput
            voiceParser={(transcript) => {
              const parsed = parseSpokenNameOrText(transcript);
              return parsed
                ? { value: parsed }
                : { error: t.accounts.accountHolderRequired };
            }}
            onVoiceValue={(val) => {
              setHolderEditedManually(true);
              setAccountHolderName(val);
              if (holderError) setHolderError(null);
            }}
          />

          <Text style={styles.typeLabel}>{t.auth.accountTypeLabel}</Text>
          <View style={styles.typeRow}>
            <TouchableOpacity
              onPress={() => setAccountType('savings')}
              accessibilityRole="button"
              style={[
                styles.typeOption,
                accountType === 'savings' ? styles.typeOptionActive : null,
              ]}
            >
              <Ionicons
                name="wallet-outline"
                size={20}
                color={
                  accountType === 'savings'
                    ? COLORS.textOnPrimary
                    : COLORS.primary
                }
              />
              <Text
                style={[
                  styles.typeOptionText,
                  accountType === 'savings'
                    ? styles.typeOptionTextActive
                    : null,
                ]}
              >
                {t.common.personal}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setAccountType('current')}
              accessibilityRole="button"
              style={[
                styles.typeOption,
                accountType === 'current' ? styles.typeOptionActive : null,
              ]}
            >
              <Ionicons
                name="storefront-outline"
                size={20}
                color={
                  accountType === 'current'
                    ? COLORS.textOnPrimary
                    : COLORS.primary
                }
              />
              <Text
                style={[
                  styles.typeOptionText,
                  accountType === 'current'
                    ? styles.typeOptionTextActive
                    : null,
                ]}
              >
                {t.common.business}
              </Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.openingHintText}>
            {accountType === 'current'
              ? t.accounts.currentOpeningHint
              : t.accounts.savingsOpeningHint}
          </Text>

          <InputField
            label={t.auth.simulatedAccNumberLabel}
            placeholder={t.auth.simulatedAccNumberPlaceholder}
            value={simulatedAccNumber}
            onChangeText={(text) => {
              const digits = normalizeDigits(text).slice(0, 12);
              setSimulatedAccNumber(digits);
              if (simulatedAccError) setSimulatedAccError(null);
              if (digits.length < 4) {
                lastSpokenAccDigitsRef.current = '';
              }
            }}
            onBlur={() => speakAccountLastFour(simulatedAccNumber)}
            keyboardType="number-pad"
            maxLength={12}
            leftIcon="card-outline"
            error={simulatedAccError}
            editable={!submitting}
          />

          {normalizeDigits(simulatedAccNumber).length >= 4 ? (
            <VoiceActionButton
              mode="speak"
              compact
              label={t.auth.speakLastFourBtn}
              textToSpeak={buildAccountNumberVoiceConfirmation(
                simulatedAccNumber,
                language
              )}
              style={styles.generateBtn}
            />
          ) : null}

          <InputField
            label={t.auth.mockUpiLabel}
            placeholder={t.auth.mockUpiPlaceholder}
            value={mockUpiId}
            onChangeText={(text) => {
              setMockUpiId(text);
              if (upiError) setUpiError(null);
            }}
            autoCapitalize="none"
            leftIcon="at-outline"
            error={upiError}
            editable={!submitting}
            speakOnBlur
            enableVoiceInput
            voiceParser={(transcript) => {
              const parsed = parseSpokenUpiId(transcript);
              return parsed ? { value: parsed } : { error: t.validation.invalidUpi };
            }}
            onVoiceValue={(val) => {
              setMockUpiId(val);
              if (upiError) setUpiError(null);
            }}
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

      <BankPickerModal
        visible={showBankPicker}
        selectedBankId={selectedBank?.id}
        onSelect={(bank) => {
          setSelectedBank(bank);
          setBankError(null);
          if (bank.id !== 'other') {
            setCustomBankName('');
          }
        }}
        onClose={() => setShowBankPicker(false)}
      />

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
    marginBottom: SPACING.xs,
  },
  openingHintText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.secondary,
    fontWeight: '700',
    marginBottom: SPACING.md,
  },
  bankSelector: {
    minHeight: 56,
    borderRadius: RADII.md,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
  },
  bankSelectorError: {
    borderColor: COLORS.error,
  },
  bankSelectorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    flex: 1,
  },
  bankSelectorValue: {
    ...TYPOGRAPHY.subheading,
    fontSize: 16,
    color: COLORS.textPrimary,
    flex: 1,
  },
  bankSelectorPlaceholder: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    flex: 1,
  },
  inlineError: {
    ...TYPOGRAPHY.caption,
    color: COLORS.error,
    marginBottom: SPACING.sm,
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
