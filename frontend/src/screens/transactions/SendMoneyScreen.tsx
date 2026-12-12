import React, { useEffect, useRef, useState } from 'react';
import {
  FlatList,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import * as Contacts from 'expo-contacts';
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
import { useBankAccounts } from '../../context/BankAccountContext';
import { useLanguage } from '../../context/LanguageContext';
import {
  parseSpokenAmount,
  parseSpokenMobileNumber,
  parseSpokenNameOrText,
  parseSpokenUpiId,
} from '../../features/voice/fieldParsers';
import { authService, transactionService } from '../../services/api';
import { formatAmountForSpeech } from '../../services/speech';
import { ApiError, AppScreenProps, SendMoneyRequest } from '../../types';
import { COLORS, RADII, SPACING, TYPOGRAPHY } from '../../utils/theme';
import {
  formatCurrencyINR,
  normalizeDigits,
  validateMobileNumber,
  validatePin,
  validateUpiId,
} from '../../utils/validation';

type RecipientMethod = 'contacts' | 'mobile' | 'upi' | 'email';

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
    : params?.recipientPhone
      ? 'mobile'
      : params?.recipientEmail
        ? 'email'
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
  const [recipientEmail, setRecipientEmail] = useState(
    params?.recipientEmail || ''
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
      : params.recipientPhone
        ? 'mobile'
        : params.recipientEmail
          ? 'email'
          : 'mobile';
    setMethod(nextMethod);
    setSelectedContactName(params.recipientName || '');
    setVerifiedRecipientName(params.recipientName || null);
    setRecipientUpi(params.recipientUpiId || '');
    setRecipientMobile(params.recipientPhone || '');
    setRecipientEmail(params.recipientEmail || '');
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
    if (method === 'email') {
      return labelName
        ? `${labelName} (${recipientEmail.trim()})`
        : recipientEmail.trim();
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

  const buildReviewSpeech = (): string => {
    const recipientText = getDisplayRecipient();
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
    } else if (method === 'upi') {
      const upiErr = validateUpiId(recipientUpi, t.validation);
      if (upiErr) {
        setError(upiErr);
        return;
      }
    } else if (!recipientEmail.trim() || !recipientEmail.includes('@')) {
      setError(t.validation.invalidEmail);
      return;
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
            : method === 'email'
              ? { email: recipientEmail.trim().toLowerCase() }
              : { phone: recipientMobile.trim() }
        );
        if (lookup.found) {
          setVerifiedRecipientName(lookup.full_name);
          if (lookup.email && !recipientEmail) {
            setRecipientEmail(lookup.email);
          }
        }
      } catch (err) {
        const apiErr = err as ApiError;
        if (apiErr.status === 404 && !apiErr.message.includes('Not Found')) {
          setError(apiErr.message);
          return;
        }
      }
    }

    setReviewStep(true);
    void speak(buildReviewSpeech());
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
    // Clear PIN immediately in component state; never store, log, or speak PIN.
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
      // Step 7: Verify PIN with backend before submitting transfer.
      try {
        const pinResult = await authService.verifyPin({ pin: enteredPin });
        if (!pinResult.verified) {
          setError(pinResult.message || t.validation.pinInvalid);
          return;
        }
      } catch (err) {
        const pinApiErr = err as ApiError;
        if (
          pinApiErr.status === 404 ||
          pinApiErr.status === 405 ||
          pinApiErr.status === 501
        ) {
          setError(t.sendMoney.pinVerificationPendingError);
          return;
        }
        setError(pinApiErr.message || t.sendMoney.transferFailedError);
        return;
      }

      // Step 8: Build transfer payload for current recipient method.
      const payload: SendMoneyRequest = {
        amount: numericAmount.toFixed(2),
        description: description.trim() || t.sendMoney.defaultNote,
        idempotency_key: idempotencyKeyRef.current,
        account_id: activeAccount?.id,
      };

      if (method === 'upi') {
        payload.receiver_upi_id = recipientUpi.trim();
        if (recipientEmail.trim().includes('@')) {
          payload.receiver_email = recipientEmail.trim().toLowerCase();
        }
      } else if (method === 'mobile' || method === 'contacts') {
        payload.receiver_phone = recipientMobile.trim();
        if (recipientEmail.trim().includes('@')) {
          payload.receiver_email = recipientEmail.trim().toLowerCase();
        }
      } else {
        payload.receiver_email = recipientEmail.trim().toLowerCase();
      }

      const response = await transactionService.sendMoney(payload);

      const confirmation = `${response.message}. ${t.history.referenceLabel}: ${response.transaction_id} • ${formatCurrencyINR(response.amount)}`;
      setSuccessMessage(confirmation);
      void speak(confirmation);
      setAmount('');
      setDescription('');
      setReviewStep(false);
      resetIdempotencyKey();
    } catch (err) {
      const apiErr = err as ApiError;
      if (apiErr.status === 422 && method !== 'email') {
        setError(t.sendMoney.recipientEmailRequiredForBackend);
      } else {
        setError(apiErr.message || t.sendMoney.transferFailedError);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const missingRecipientHint =
    params?.recipientName &&
    !recipientMobile.trim() &&
    !recipientUpi.trim() &&
    !recipientEmail.trim()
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
        <ErrorMessage variant="warning" message={t.sendMoney.simulatedUpiBanner} />
        <ErrorMessage variant="warning" message={missingRecipientHint} />
        <ErrorMessage variant="warning" message={missingAmountHint} />
        <Text style={styles.subtitle}>{t.sendMoney.backendLimitNote}</Text>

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
                  { key: 'email', label: t.sendMoney.methodEmail },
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
                    setRecipientEmail('');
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
                      readback: `${t.sendMoney.recipientSummaryLabel}: ${parsed.split('').join(' ')}`,
                    };
                  }}
                  onVoiceValue={(val) => {
                    setRecipientMobile(val);
                    setSelectedContactName('');
                    setVerifiedRecipientName(null);
                    setRecipientEmail('');
                    resetIdempotencyKey();
                  }}
                  formatReadback={(val) =>
                    `${t.sendMoney.recipientSummaryLabel}: ${val.split('').join(' ')}`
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
                  setRecipientEmail('');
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
                    readback: `${t.sendMoney.recipientSummaryLabel}: ${parsed.split('').join(' ')}`,
                  };
                }}
                onVoiceValue={(val) => {
                  setRecipientMobile(val);
                  setVerifiedRecipientName(null);
                  setRecipientEmail('');
                  resetIdempotencyKey();
                }}
                formatReadback={(val) =>
                  `${t.sendMoney.recipientSummaryLabel}: ${val.split('').join(' ')}`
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
                  setRecipientEmail('');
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
                  setRecipientEmail('');
                  resetIdempotencyKey();
                }}
              />
            ) : null}

            {method === 'email' ? (
              <InputField
                label={t.sendMoney.emailInputLabel}
                placeholder={t.sendMoney.emailInputPlaceholder}
                value={recipientEmail}
                onChangeText={(text) => {
                  setRecipientEmail(text);
                  setVerifiedRecipientName(null);
                  resetIdempotencyKey();
                }}
                keyboardType="email-address"
                autoCapitalize="none"
                leftIcon="mail-outline"
                speakOnBlur
                enableVoiceInput
                onVoiceValue={(val) => {
                  setRecipientEmail(val.replace(/\s+/g, '').toLowerCase());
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

              <Text style={styles.pinPendingNote}>
                {t.sendMoney.pinPendingNote}
              </Text>
            </View>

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

            {submitting ? (
              <LoadingIndicator message={t.sendMoney.processingMessage} />
            ) : (
              <>
                <PrimaryButton
                  title={t.sendMoney.confirmAndPayButton}
                  iconName="send-outline"
                  onPress={() => void handleConfirmAndPay()}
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
                    setRecipientEmail('');
                    setContactsModalOpen(false);
                    resetIdempotencyKey();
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
  pinPendingNote: {
    ...TYPOGRAPHY.caption,
    color: COLORS.warning,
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
