import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  FlatList,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import * as Contacts from 'expo-contacts';
import { Ionicons } from '@expo/vector-icons';
import {
  BankLogo,
  ErrorMessage,
  InputField,
  LoadingIndicator,
  PrimaryButton,
  ScreenContainer,
  VoiceActionButton,
} from '../../components';
import { useAuth } from '../../context/AuthContext';
import { useBankAccounts } from '../../context/BankAccountContext';
import { useLanguage } from '../../context/LanguageContext';
import {
  parseSpokenAmount,
  parseSpokenMobileNumber,
  parseSpokenNameOrText,
  parseSpokenUpiId,
} from '../../features/voice/fieldParsers';
import { authService, transactionService } from '../../services/api';
import {
  authenticateWithBiometrics,
  getBiometricCapability,
  getBiometricCredential,
} from '../../services/biometrics';
import {
  formatAmountForSpeech,
  formatPhoneNumberForSpeech,
  formatUpiHandleForSpeech,
} from '../../services/speech';
import { AppScreenProps, SendMoneyRequest } from '../../types';
import { resolveLocalizedError } from '../../utils/errorHelpers';
import { COLORS, RADII, SPACING, TYPOGRAPHY } from '../../utils/theme';
import {
  buildTransferSuccessSpeech,
  formatCurrencyINR,
  normalizeDigits,
  validateMobileNumber,
  validatePin,
  validateUpiId,
} from '../../utils/validation';

type RecipientMethod = 'contacts' | 'mobile' | 'upi';

interface ContactChoice {
  id: string;
  name: string;
  phone: string;
}

function generateUuidV4(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const rand = Math.floor(Math.random() * 16);
    const value = char === 'x' ? rand : (rand & 0x3) | 0x8;
    return value.toString(16);
  });
}

export const SendMoneyScreen: React.FC<AppScreenProps<'SendMoney'>> = ({
  navigation,
  route,
}) => {
  const { isAuthenticated, isDemoPreview } = useAuth();
  const { activeAccount } = useBankAccounts();
  const { language, t, speak } = useLanguage();
  const params = route.params;

  const initialMethod: RecipientMethod = params?.recipientUpiId
    ? 'upi'
    : 'mobile';

  const [method, setMethod] = useState<RecipientMethod>(initialMethod);
  const [selectedContactName, setSelectedContactName] = useState(
    params?.recipientName || ''
  );
  const [recipientMobile, setRecipientMobile] = useState(
    params?.recipientPhone || ''
  );
  const [recipientUpi, setRecipientUpi] = useState(
    params?.recipientUpiId || ''
  );
  const [biometricPayAvailable, setBiometricPayAvailable] = useState(false);
  const [authMethod, setAuthMethod] = useState<'pin' | 'biometric'>('pin');

  useFocusEffect(
    useCallback(() => {
      let active = true;
      async function checkBiometricPay() {
        const [capability, stored] = await Promise.all([
          getBiometricCapability(),
          getBiometricCredential(),
        ]);
        if (active) {
          const ready = Boolean(
            capability.available && capability.enrolled && !capability.isWeb && stored
          );
          setBiometricPayAvailable(ready);
          if (!ready) {
            setAuthMethod('pin');
          }
        }
      }
      void checkBiometricPay();
      return () => {
        active = false;
      };
    }, [])
  );
  const [verifiedRecipientName, setVerifiedRecipientName] = useState<string | null>(
    params?.recipientName || null
  );
  const [amount, setAmount] = useState(params?.presetAmount || '');
  const [description, setDescription] = useState(params?.note || '');
  const [pin, setPin] = useState('');
  const [reviewStep, setReviewStep] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [contactsModalOpen, setContactsModalOpen] = useState(false);
  const [contactsList, setContactsList] = useState<ContactChoice[]>([]);
  const [loadingContacts, setLoadingContacts] = useState(false);

  const idempotencyKeyRef = useRef<string>(generateUuidV4());

  useEffect(() => {
    if (!params) {
      return;
    }
    const nextMethod: RecipientMethod = params.recipientUpiId
      ? 'upi'
      : 'mobile';
    setMethod(nextMethod);
    setSelectedContactName(params.recipientName || '');
    setVerifiedRecipientName(params.recipientName || null);
    setRecipientUpi(params.recipientUpiId || '');
    setRecipientMobile(params.recipientPhone || '');
    setAmount(params.presetAmount || '');
    setDescription(params.note || '');
    setPin('');
    setReviewStep(false);
    setError(null);
    setSuccessMessage(null);
    idempotencyKeyRef.current = generateUuidV4();
  }, [params]);

  const resetIdempotencyKey = () => {
    idempotencyKeyRef.current = generateUuidV4();
  };

  const getDisplayRecipient = (): string => {
    const labelName = verifiedRecipientName || selectedContactName;
    if (method === 'upi') {
      return labelName
        ? `${labelName} (${recipientUpi.trim()})`
        : recipientUpi.trim();
    }
    if (labelName) {
      return `${labelName} (${recipientMobile})`;
    }
    return recipientMobile.trim();
  };

  const handleOpenContacts = async () => {
    setError(null);
    if (Platform.OS === 'web') {
      setError(t.sendMoney.contactsUnavailableWeb);
      return;
    }

    setLoadingContacts(true);
    try {
      const { status } = await Contacts.requestPermissionsAsync();
      if (status !== 'granted') {
        setError(t.sendMoney.contactsDeniedError);
        return;
      }

      const { data } = await Contacts.getContactsAsync({
        fields: [Contacts.Fields.Name, Contacts.Fields.PhoneNumbers],
      });

      const formatted: ContactChoice[] = [];
      for (const item of data) {
        const phone = item.phoneNumbers?.[0]?.number;
        if (phone) {
          const cleaned = normalizeDigits(phone).slice(-10);
          if (cleaned.length === 10) {
            formatted.push({
              id: item.id || cleaned,
              name: item.name || cleaned,
              phone: cleaned,
            });
          }
        }
      }

      if (formatted.length === 0) {
        setError(t.sendMoney.contactsEmpty);
        return;
      }

      setContactsList(formatted);
      setContactsModalOpen(true);
    } catch {
      setError(t.sendMoney.contactsDeniedError);
    } finally {
      setLoadingContacts(false);
    }
  };

  const getSpokenRecipient = (): string => {
    const labelName = (verifiedRecipientName || selectedContactName).trim();
    if (method === 'upi') {
      const spokenUpi = formatUpiHandleForSpeech(recipientUpi.trim(), language);
      return labelName ? `${labelName} (${spokenUpi})` : spokenUpi;
    }
    const spokenPhone = formatPhoneNumberForSpeech(recipientMobile, language);
    if (labelName && normalizeDigits(labelName) !== normalizeDigits(recipientMobile)) {
      return `${labelName}, ${spokenPhone}`;
    }
    return spokenPhone;
  };

  const buildReviewSpeech = (): string => {
    const recipientText = getSpokenRecipient();
    const amountSpeech = formatAmountForSpeech(amount, language);
    const noteText = description.trim() || t.sendMoney.defaultNote;
    return `${t.sendMoney.recipientSummaryLabel}: ${recipientText}. ${t.sendMoney.amountSummaryLabel}: ${amountSpeech}. ${t.sendMoney.noteSummaryLabel}: ${noteText}.`;
  };

  const handleReviewPayment = async () => {
    if (submitting) {
      return;
    }
    setError(null);
    setSuccessMessage(null);

    if (method === 'mobile' || method === 'contacts') {
      const mobileErr = validateMobileNumber(recipientMobile, t.validation);
      if (mobileErr) {
        setError(mobileErr);
        return;
      }
    } else {
      const upiErr = validateUpiId(recipientUpi, t.validation);
      if (upiErr) {
        setError(upiErr);
        return;
      }
    }

    const numericAmount = Number.parseFloat(amount);
    if (Number.isNaN(numericAmount) || numericAmount <= 0) {
      setError(t.validation.invalidAmount);
      return;
    }

    if (isAuthenticated && !isDemoPreview) {
      try {
        const lookup = await transactionService.lookupRecipient(
          method === 'upi'
            ? { upi_id: recipientUpi.trim() }
            : { phone: recipientMobile.trim() }
        );
        if (lookup.found && lookup.recipient_type === 'swarpay_registered') {
          setVerifiedRecipientName(lookup.full_name || null);
        }
      } catch (err) {
        if (
          err &&
          typeof err === 'object' &&
          'status' in err &&
          (err as { status?: number | null }).status === 404
        ) {
          setError(
            resolveLocalizedError(
              err,
              language,
              t.sendMoney.unverifiedRecipientError
            )
          );
          return;
        }
      }
    }

    setReviewStep(true);
    void speak(buildReviewSpeech());
  };

  const handlePaymentSuccessResponse = (response: {
    transaction_id: string;
    amount: string;
    status: string;
    already_processed?: boolean;
    receiver_name?: string | null;
  }) => {
    if (response.already_processed) {
      const replayText = `${t.sendMoney.alreadyProcessedNotice} (${t.history.referenceLabel}: ${response.transaction_id})`;
      setSuccessMessage(replayText);
      void speak(t.sendMoney.alreadyProcessedNotice);
    } else {
      const recipientLabel =
        (response.receiver_name || '').trim() ||
        verifiedRecipientName ||
        selectedContactName ||
        (method === 'upi' ? recipientUpi.trim() : recipientMobile.trim());
      const displayMessage = buildTransferSuccessSpeech(
        recipientLabel,
        response.amount,
        language,
        response.status
      );
      const trimmedRecipient = recipientLabel.trim();
      const recipientDigits = normalizeDigits(trimmedRecipient);
      let spokenRecipient = trimmedRecipient;
      if (/^0?\d{10}$/.test(trimmedRecipient) || (recipientDigits.length >= 10 && recipientDigits === trimmedRecipient)) {
        const digitSpeech = formatPhoneNumberForSpeech(trimmedRecipient, language).replace(/\.$/, '');
        spokenRecipient =
          language === 'en' && digitSpeech
            ? `${digitSpeech.charAt(0).toLowerCase()}${digitSpeech.slice(1)}`
            : digitSpeech;
      } else if (trimmedRecipient.includes('@')) {
        spokenRecipient = formatUpiHandleForSpeech(trimmedRecipient, language);
      }
      const spokenConfirmation = buildTransferSuccessSpeech(
        spokenRecipient,
        response.amount,
        language,
        response.status
      );
      setSuccessMessage(
        `${displayMessage} (${t.history.referenceLabel}: ${response.transaction_id})`
      );
      void speak(spokenConfirmation);
    }
    setAmount('');
    setDescription('');
    setReviewStep(false);
    resetIdempotencyKey();
  };

  const handleBiometricPay = async () => {
    if (submitting) {
      return;
    }

    setError(null);
    setSuccessMessage(null);

    if (isDemoPreview || !isAuthenticated) {
      setError(t.sendMoney.demoBlockedError);
      return;
    }

    const numericAmount = Number.parseFloat(amount);
    if (Number.isNaN(numericAmount) || numericAmount <= 0) {
      setError(t.validation.invalidAmount);
      return;
    }

    const stored = await getBiometricCredential();
    if (!stored) {
      setError(t.biometrics.notEnrolledHint);
      setAuthMethod('pin');
      return;
    }

    const bioRes = await authenticateWithBiometrics(
      t.biometrics.payPrompt,
      t.common.cancel
    );
    if (!bioRes.success) {
      setError(t.biometrics.fallbackToPinHint);
      setAuthMethod('pin');
      return;
    }

    setSubmitting(true);
    try {
      const payload: SendMoneyRequest = {
        amount: numericAmount.toFixed(2),
        description: description.trim() || t.sendMoney.defaultNote,
        idempotency_key: idempotencyKeyRef.current,
        account_id: activeAccount?.id,
        auth_method: 'biometric',
        biometric_token: stored.biometricToken,
      };

      const enteredName = (verifiedRecipientName || selectedContactName).trim();
      if (enteredName) {
        payload.receiver_name = enteredName;
      }

      if (method === 'upi') {
        payload.receiver_upi_id = recipientUpi.trim();
      } else {
        payload.receiver_phone = recipientMobile.trim();
      }

      const response = await transactionService.sendMoney(payload);
      handlePaymentSuccessResponse(response);
    } catch (err) {
      setError(
        resolveLocalizedError(err, language, t.sendMoney.transferFailedError)
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmAndPay = async () => {
    if (submitting) {
      return;
    }

    setError(null);
    setSuccessMessage(null);

    const pinError = validatePin(pin, t.validation);
    if (pinError) {
      setError(pinError);
      return;
    }

    const enteredPin = pin;
    setPin('');

    if (isDemoPreview || !isAuthenticated) {
      setError(t.sendMoney.demoBlockedError);
      return;
    }

    const numericAmount = Number.parseFloat(amount);
    if (Number.isNaN(numericAmount) || numericAmount <= 0) {
      setError(t.validation.invalidAmount);
      return;
    }

    setSubmitting(true);
    try {
      try {
        const pinResult = await authService.verifyPin({ pin: enteredPin });
        if (!pinResult.verified) {
          setError(pinResult.message || t.validation.pinInvalid);
          return;
        }
      } catch (err) {
        setError(
          resolveLocalizedError(
            err,
            language,
            t.sendMoney.pinVerificationPendingError
          )
        );
        return;
      }

      const payload: SendMoneyRequest = {
        amount: numericAmount.toFixed(2),
        description: description.trim() || t.sendMoney.defaultNote,
        idempotency_key: idempotencyKeyRef.current,
        account_id: activeAccount?.id,
        auth_method: 'pin',
        pin: enteredPin.trim(),
      };

      const enteredName = (verifiedRecipientName || selectedContactName).trim();
      if (enteredName) {
        payload.receiver_name = enteredName;
      }

      if (method === 'upi') {
        payload.receiver_upi_id = recipientUpi.trim();
      } else {
        payload.receiver_phone = recipientMobile.trim();
      }

      const response = await transactionService.sendMoney(payload);
      handlePaymentSuccessResponse(response);
    } catch (err) {
      setError(
        resolveLocalizedError(err, language, t.sendMoney.transferFailedError)
      );
    } finally {
      setSubmitting(false);
    }
  };

  const missingRecipientHint =
    params?.recipientName &&
    !recipientMobile.trim() &&
    !recipientUpi.trim()
      ? `${t.sendMoney.selectedRecipientLabel}: ${params.recipientName}. ${t.voice.sendMoneyMissingRecipient}`
      : null;

  const missingAmountHint =
    (params?.recipientName || params?.recipientPhone || params?.recipientUpiId) &&
    !amount.trim()
      ? t.voice.sendMoneyMissingAmount
      : null;

  return (
    <ScreenContainer>
      <View style={styles.card}>
        <Text style={styles.title}>{t.sendMoney.screenTitle}</Text>
        {activeAccount ? (
          <View style={styles.senderAccountBanner}>
            <BankLogo
              bankId={activeAccount.bankId}
              bankName={activeAccount.bankName || activeAccount.displayName}
              size={32}
            />
            <View style={styles.senderAccountTextBlock}>
              <Text style={styles.senderAccountName}>
                {activeAccount.bankName || activeAccount.displayName} ({activeAccount.maskedAccountNumber})
              </Text>
            </View>
          </View>
        ) : null}
        <Text style={styles.subtitle}>{t.sendMoney.backendLimitNote}</Text>
        {missingRecipientHint ? (
          <View style={styles.hintBanner}>
            <Text style={styles.hintBannerText}>{missingRecipientHint}</Text>
          </View>
        ) : null}
        {missingAmountHint ? (
          <View style={styles.hintBanner}>
            <Text style={styles.hintBannerText}>{missingAmountHint}</Text>
          </View>
        ) : null}

        <VoiceActionButton
          mode="speak"
          label={t.common.listenInstructions}
          textToSpeak={t.sendMoney.voiceFieldPrompt}
          style={styles.voiceGap}
        />

        <ErrorMessage message={error} variant="error" />
        <ErrorMessage message={successMessage} variant="success" />

        {!reviewStep ? (
          <>
            <Text style={styles.methodLabel}>
              {t.sendMoney.recipientMethodLabel}
            </Text>
            <View style={styles.methodTabs}>
              {(
                [
                  { key: 'contacts', label: t.sendMoney.methodContacts },
                  { key: 'mobile', label: t.sendMoney.methodMobile },
                  { key: 'upi', label: t.sendMoney.methodUpi },
                ] as const
              ).map((tab) => (
                <TouchableOpacity
                  key={tab.key}
                  onPress={() => {
                    setMethod(tab.key);
                    setError(null);
                  }}
                  accessibilityRole="button"
                  style={[
                    styles.methodTab,
                    method === tab.key ? styles.methodTabActive : null,
                  ]}
                >
                  <Text
                    style={[
                      styles.methodTabText,
                      method === tab.key ? styles.methodTabTextActive : null,
                    ]}
                  >
                    {tab.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {method === 'contacts' ? (
              <View style={styles.contactsSection}>
                {loadingContacts ? (
                  <LoadingIndicator message={t.common.loading} />
                ) : (
                  <PrimaryButton
                    title={t.sendMoney.pickFromContactsBtn}
                    iconName="people-outline"
                    onPress={() => void handleOpenContacts()}
                    variant="outline"
                    style={styles.buttonGap}
                  />
                )}
                <InputField
                  label={t.sendMoney.mobileInputLabel}
                  placeholder={t.sendMoney.mobileInputPlaceholder}
                  value={recipientMobile}
                  onChangeText={(text) => {
                    setRecipientMobile(normalizeDigits(text).slice(0, 10));
                    setSelectedContactName('');
                    setVerifiedRecipientName(null);
                    resetIdempotencyKey();
                  }}
                  keyboardType="phone-pad"
                  maxLength={10}
                  leftIcon="call-outline"
                  speakOnBlur
                  enableVoiceInput
                  voiceParser={(transcript) => {
                    const parsed = parseSpokenMobileNumber(transcript);
                    if (!parsed) {
                      return { error: t.validation.mobileInvalidIndian };
                    }
                    return {
                      value: parsed,
                      readback: `${t.sendMoney.recipientSummaryLabel}: ${formatPhoneNumberForSpeech(parsed, language)}`,
                    };
                  }}
                  onVoiceValue={(val) => {
                    setRecipientMobile(val);
                    setSelectedContactName('');
                    setVerifiedRecipientName(null);
                    resetIdempotencyKey();
                  }}
                  formatReadback={(val) =>
                    `${t.sendMoney.recipientSummaryLabel}: ${formatPhoneNumberForSpeech(val, language)}`
                  }
                />
              </View>
            ) : null}

            {method === 'mobile' ? (
              <InputField
                label={t.sendMoney.mobileInputLabel}
                placeholder={t.sendMoney.mobileInputPlaceholder}
                value={recipientMobile}
                onChangeText={(text) => {
                  setRecipientMobile(normalizeDigits(text).slice(0, 10));
                  setVerifiedRecipientName(null);
                  resetIdempotencyKey();
                }}
                keyboardType="phone-pad"
                maxLength={10}
                leftIcon="call-outline"
                speakOnBlur
                enableVoiceInput
                voiceParser={(transcript) => {
                  const parsed = parseSpokenMobileNumber(transcript);
                  if (!parsed) {
                    return { error: t.validation.mobileInvalidIndian };
                  }
                  return {
                    value: parsed,
                    readback: `${t.sendMoney.recipientSummaryLabel}: ${formatPhoneNumberForSpeech(parsed, language)}`,
                  };
                }}
                onVoiceValue={(val) => {
                  setRecipientMobile(val);
                  setVerifiedRecipientName(null);
                  resetIdempotencyKey();
                }}
                formatReadback={(val) =>
                  `${t.sendMoney.recipientSummaryLabel}: ${formatPhoneNumberForSpeech(val, language)}`
                }
              />
            ) : null}

            {method === 'upi' ? (
              <InputField
                label={t.sendMoney.upiInputLabel}
                placeholder={t.sendMoney.upiInputPlaceholder}
                value={recipientUpi}
                onChangeText={(text) => {
                  setRecipientUpi(text);
                  setVerifiedRecipientName(null);
                  resetIdempotencyKey();
                }}
                autoCapitalize="none"
                leftIcon="at-outline"
                speakOnBlur
                enableVoiceInput
                voiceParser={(transcript) => {
                  const parsed = parseSpokenUpiId(transcript);
                  return parsed
                    ? { value: parsed }
                    : { error: t.validation.invalidUpi };
                }}
                onVoiceValue={(val) => {
                  setRecipientUpi(val);
                  setVerifiedRecipientName(null);
                  resetIdempotencyKey();
                }}
              />
            ) : null}

            <InputField
              label={t.sendMoney.amountLabel}
              placeholder={t.sendMoney.amountPlaceholder}
              value={amount}
              onChangeText={(text) => {
                setAmount(text);
                resetIdempotencyKey();
              }}
              keyboardType="decimal-pad"
              leftIcon="cash-outline"
              editable={!submitting}
              speakOnBlur
              enableVoiceInput
              confirmVoiceInput
              voiceParser={(transcript) => {
                const parsed = parseSpokenAmount(transcript);
                if (!parsed) {
                  return { error: t.validation.invalidAmount };
                }
                return {
                  value: parsed,
                  readback: `${t.sendMoney.amountSummaryLabel}: ${formatAmountForSpeech(
                    parsed,
                    language
                  )}`,
                };
              }}
              onVoiceValue={(val) => {
                setAmount(val);
                resetIdempotencyKey();
              }}
              formatReadback={(val) =>
                `${t.sendMoney.amountSummaryLabel}: ${formatAmountForSpeech(
                  val,
                  language
                )}`
              }
            />

            <InputField
              label={t.sendMoney.noteLabel}
              placeholder={t.sendMoney.notePlaceholder}
              value={description}
              onChangeText={(text) => {
                setDescription(text);
                resetIdempotencyKey();
              }}
              leftIcon="chatbubble-ellipses-outline"
              editable={!submitting}
              speakOnBlur
              enableVoiceInput
              voiceParser={(transcript) => ({
                value: parseSpokenNameOrText(transcript),
              })}
              onVoiceValue={(val) => {
                setDescription(val);
                resetIdempotencyKey();
              }}
            />

            <PrimaryButton
              title={t.sendMoney.reviewButton}
              iconName="checkmark-done-outline"
              onPress={() => void handleReviewPayment()}
              variant="secondary"
              disabled={submitting}
              style={styles.buttonGap}
            />
          </>
        ) : (
          <>
            <View style={styles.reviewCard}>
              <Text style={styles.reviewTitle}>
                {t.sendMoney.reviewCardTitle}
              </Text>
              {activeAccount ? (
                <View style={styles.reviewRow}>
                  <Text style={styles.reviewLabel}>
                    {t.sendMoney.sourceAccountLabel}
                  </Text>
                  <Text style={styles.reviewValue}>
                    {`${activeAccount.bankName || activeAccount.displayName} (${activeAccount.maskedAccountNumber})`}
                  </Text>
                </View>
              ) : null}
              <View style={styles.reviewRow}>
                <Text style={styles.reviewLabel}>
                  {t.sendMoney.recipientSummaryLabel}
                </Text>
                <Text style={styles.reviewValue}>{getDisplayRecipient()}</Text>
              </View>
              <View style={styles.reviewRow}>
                <Text style={styles.reviewLabel}>
                  {t.sendMoney.amountSummaryLabel}
                </Text>
                <Text style={styles.reviewAmount}>
                  {formatCurrencyINR(amount)}
                </Text>
              </View>
              <View style={styles.reviewRow}>
                <Text style={styles.reviewLabel}>
                  {t.sendMoney.noteSummaryLabel}
                </Text>
                <Text style={styles.reviewValue}>
                  {description.trim() || t.sendMoney.defaultNote}
                </Text>
              </View>

              <VoiceActionButton
                mode="speak"
                label={t.sendMoney.readDetailsAloud}
                textToSpeak={buildReviewSpeech()}
                style={styles.reviewVoiceBtn}
              />

              <Text style={styles.disclosureNote}>
                {t.sendMoney.simulatedUpiBanner}
              </Text>
            </View>

            <Text style={styles.methodLabel}>{t.biometrics.authMethodLabel}</Text>
            <View style={styles.authToggleRow}>
              <TouchableOpacity
                onPress={() => {
                  setAuthMethod('pin');
                  setError(null);
                }}
                accessibilityRole="button"
                style={[
                  styles.authToggleBtn,
                  authMethod === 'pin' ? styles.authToggleBtnActive : null,
                ]}
              >
                <Ionicons
                  name="keypad-outline"
                  size={18}
                  color={authMethod === 'pin' ? COLORS.textOnPrimary : COLORS.primary}
                />
                <Text
                  style={[
                    styles.authToggleText,
                    authMethod === 'pin' ? styles.authToggleTextActive : null,
                  ]}
                >
                  {t.biometrics.payWithPinBtn}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => {
                  if (!biometricPayAvailable) {
                    setError(t.biometrics.notEnrolledHint);
                    return;
                  }
                  setAuthMethod('biometric');
                  setError(null);
                }}
                accessibilityRole="button"
                style={[
                  styles.authToggleBtn,
                  authMethod === 'biometric' ? styles.authToggleBtnActive : null,
                  !biometricPayAvailable ? styles.authToggleBtnDisabled : null,
                ]}
              >
                <Ionicons
                  name="finger-print-outline"
                  size={18}
                  color={
                    authMethod === 'biometric'
                      ? COLORS.textOnPrimary
                      : COLORS.primary
                  }
                />
                <Text
                  style={[
                    styles.authToggleText,
                    authMethod === 'biometric'
                      ? styles.authToggleTextActive
                      : null,
                  ]}
                >
                  {t.biometrics.payWithBiometricsBtn}
                </Text>
              </TouchableOpacity>
            </View>

            {authMethod === 'pin' ? (
              <InputField
                label={t.sendMoney.pinConfirmLabel}
                placeholder={t.auth.pinPlaceholder}
                value={pin}
                onChangeText={(text) => setPin(normalizeDigits(text).slice(0, 6))}
                keyboardType="number-pad"
                maxLength={6}
                leftIcon="lock-closed-outline"
                isSecret
                editable={!submitting}
              />
            ) : null}

            {submitting ? (
              <LoadingIndicator message={t.sendMoney.processingMessage} />
            ) : (
              <>
                <PrimaryButton
                  title={
                    authMethod === 'biometric'
                      ? t.biometrics.payWithBiometricsBtn
                      : t.sendMoney.confirmAndPayButton
                  }
                  iconName={
                    authMethod === 'biometric'
                      ? 'finger-print-outline'
                      : 'send-outline'
                  }
                  onPress={() =>
                    void (authMethod === 'biometric'
                      ? handleBiometricPay()
                      : handleConfirmAndPay())
                  }
                  variant="secondary"
                  style={styles.buttonGap}
                />
                <PrimaryButton
                  title={t.sendMoney.editDetailsButton}
                  iconName="create-outline"
                  onPress={() => {
                    setPin('');
                    setReviewStep(false);
                    setError(null);
                  }}
                  variant="outline"
                  style={styles.buttonGap}
                />
              </>
            )}
          </>
        )}

        {successMessage ? (
          <PrimaryButton
            title={t.sendMoney.viewHistoryButton}
            iconName="receipt-outline"
            onPress={() => navigation.navigate('TransactionHistory')}
            variant="primary"
            style={styles.buttonGap}
          />
        ) : null}

        <PrimaryButton
          title={t.common.backToHome}
          iconName="home-outline"
          onPress={() => {
            setPin('');
            navigation.navigate('Home');
          }}
          variant="outline"
          disabled={submitting}
        />
      </View>

      <Modal visible={contactsModalOpen} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              {t.sendMoney.chooseContactTitle}
            </Text>
            <FlatList
              data={contactsList}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <TouchableOpacity
                  onPress={() => {
                    setSelectedContactName(item.name);
                    setVerifiedRecipientName(item.name);
                    setRecipientMobile(item.phone);
                    setContactsModalOpen(false);
                    resetIdempotencyKey();
                    const phoneSpeech = formatPhoneNumberForSpeech(item.phone, language);
                    const hasDistinctName =
                      Boolean(item.name) && normalizeDigits(item.name) !== item.phone;
                    void speak(
                      hasDistinctName
                        ? `${item.name}. ${t.auth.mobileLabel}: ${phoneSpeech}`
                        : `${t.auth.mobileLabel}: ${phoneSpeech}`
                    );
                  }}
                  style={styles.contactRow}
                >
                  <Ionicons
                    name="person-circle-outline"
                    size={28}
                    color={COLORS.primary}
                  />
                  <View style={styles.contactTextBlock}>
                    <Text style={styles.contactName}>{item.name}</Text>
                    <Text style={styles.contactPhone}>{item.phone}</Text>
                  </View>
                </TouchableOpacity>
              )}
            />
            <PrimaryButton
              title={t.common.cancel}
              onPress={() => setContactsModalOpen(false)}
              variant="outline"
            />
          </View>
        </View>
      </Modal>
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
  title: {
    ...TYPOGRAPHY.heading,
    marginBottom: SPACING.xs,
  },
  senderAccountBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    backgroundColor: COLORS.primaryLight,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.primary,
    padding: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  senderAccountTextBlock: {
    flex: 1,
  },
  senderAccountName: {
    ...TYPOGRAPHY.caption,
    color: COLORS.primaryDark,
    fontWeight: '700',
  },
  hintBanner: {
    backgroundColor: COLORS.primaryLight,
    borderRadius: RADII.md,
    padding: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.primary,
    marginBottom: SPACING.sm,
  },
  hintBannerText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.primaryDark,
  },
  authToggleRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  authToggleBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: RADII.md,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.surface,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
  },
  authToggleBtnActive: {
    backgroundColor: COLORS.primary,
  },
  authToggleBtnDisabled: {
    opacity: 0.55,
  },
  authToggleText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.primary,
    fontWeight: '700',
    flexShrink: 1,
    textAlign: 'center',
  },
  authToggleTextActive: {
    color: COLORS.textOnPrimary,
  },
  subtitle: {
    ...TYPOGRAPHY.caption,
    marginBottom: SPACING.md,
  },
  voiceGap: {
    marginBottom: SPACING.md,
  },
  methodLabel: {
    ...TYPOGRAPHY.subheading,
    fontSize: 16,
    marginBottom: SPACING.xs,
  },
  methodTabs: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.xs,
    marginBottom: SPACING.md,
  },
  methodTab: {
    minHeight: 44,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: RADII.full,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.surface,
    justifyContent: 'center',
  },
  methodTabActive: {
    backgroundColor: COLORS.primary,
  },
  methodTabText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.primary,
  },
  methodTabTextActive: {
    color: COLORS.textOnPrimary,
  },
  contactsSection: {
    marginBottom: SPACING.xs,
  },
  reviewCard: {
    backgroundColor: COLORS.background,
    borderRadius: RADII.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  reviewTitle: {
    ...TYPOGRAPHY.subheading,
    color: COLORS.primary,
    marginBottom: SPACING.sm,
  },
  reviewRow: {
    paddingVertical: SPACING.xs,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  reviewLabel: {
    ...TYPOGRAPHY.caption,
  },
  reviewValue: {
    ...TYPOGRAPHY.body,
    fontWeight: '600',
  },
  reviewAmount: {
    ...TYPOGRAPHY.heading,
    color: COLORS.secondaryDark,
  },
  reviewVoiceBtn: {
    marginTop: SPACING.md,
  },
  disclosureNote: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: SPACING.sm,
  },
  buttonGap: {
    marginBottom: SPACING.sm,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'center',
    padding: SPACING.md,
  },
  modalCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: SPACING.lg,
    maxHeight: '80%',
  },
  modalTitle: {
    ...TYPOGRAPHY.heading,
    marginBottom: SPACING.md,
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: SPACING.sm,
  },
  contactTextBlock: {
    flex: 1,
  },
  contactName: {
    ...TYPOGRAPHY.subheading,
    fontSize: 16,
  },
  contactPhone: {
    ...TYPOGRAPHY.caption,
  },
});
