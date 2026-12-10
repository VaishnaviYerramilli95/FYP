import React, { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  ErrorMessage,
  InputField,
  LoadingIndicator,
  PrimaryButton,
  ScreenContainer,
} from '../../components';
import { useAuth } from '../../context/AuthContext';
import { transactionService } from '../../services/api';
import { ApiError, AppScreenProps } from '../../types';
import { COLORS, RADII, SPACING, TYPOGRAPHY } from '../../utils/theme';
import {
  formatCurrencyINR,
  normalizeDigits,
  validatePin,
} from '../../utils/validation';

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
  const params = route.params;

  const [recipientEmail, setRecipientEmail] = useState(
    params?.recipientEmail || ''
  );
  const [amount, setAmount] = useState(params?.presetAmount || '');
  const [description, setDescription] = useState(params?.note || '');
  const [pin, setPin] = useState('');
  const [reviewStep, setReviewStep] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const idempotencyKeyRef = useRef<string>(generateUuidV4());

  const resetIdempotencyKey = () => {
    idempotencyKeyRef.current = generateUuidV4();
  };

  const handleReviewPayment = () => {
    if (submitting) {
      return;
    }
    setError(null);
    setSuccessMessage(null);

    if (!recipientEmail.trim() || !recipientEmail.includes('@')) {
      setError(
        'Current backend POST /transactions/send requires a valid receiver_email. Mobile number, UPI ID, and QR recipient lookup are Pending – Member 2.'
      );
      return;
    }

    const numericAmount = Number.parseFloat(amount);
    if (Number.isNaN(numericAmount) || numericAmount <= 0) {
      setError('Enter a valid amount greater than 0.');
      return;
    }

    setReviewStep(true);
  };

  const handleConfirmAndPay = async () => {
    if (submitting) {
      return;
    }

    setError(null);
    setSuccessMessage(null);

    const pinError = validatePin(pin);
    if (pinError) {
      setError(pinError);
      return;
    }

    if (isDemoPreview || !isAuthenticated) {
      setPin('');
      setError(
        'Demo Preview Mode: Cannot confirm simulated payment without an authenticated backend session.'
      );
      return;
    }

    const numericAmount = Number.parseFloat(amount);
    if (Number.isNaN(numericAmount) || numericAmount <= 0) {
      setPin('');
      setError('Enter a valid amount greater than 0.');
      return;
    }

    // Clear PIN immediately in memory; never store or log PIN values.
    setPin('');
    setSubmitting(true);

    try {
      const response = await transactionService.sendMoney({
        receiver_email: recipientEmail.trim().toLowerCase(),
        amount: numericAmount.toFixed(2),
        description: description.trim() || 'Payment',
        idempotency_key: idempotencyKeyRef.current,
      });

      setSuccessMessage(
        `${response.message}. Reference ID: ${response.transaction_id} • Amount: ${formatCurrencyINR(response.amount)}`
      );
      setAmount('');
      setDescription('');
      setReviewStep(false);
      resetIdempotencyKey();
    } catch (err) {
      const apiErr = err as ApiError;
      setError(apiErr.message || 'Simulated transfer failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScreenContainer>
      <View style={styles.card}>
        <Text style={styles.title}>Send Money (Simulated UPI)</Text>
        <Text style={styles.subtitle}>
          Backend limitation: POST /transactions/send currently identifies
          recipients by email only. Phone, UPI ID, and QR recipient resolution
          are Pending – Member 2.
        </Text>

        {params?.recipientName || params?.recipientPhone ? (
          <View style={styles.handoffBox}>
            <Text style={styles.handoffTitle}>Selected Recipient Details</Text>
            {params?.recipientName ? (
              <Text style={styles.handoffText}>
                Name: {params.recipientName}
              </Text>
            ) : null}
            {params?.recipientPhone ? (
              <Text style={styles.handoffText}>
                Mobile / UPI: {params.recipientPhone} (requires backend email
                mapping until Member 2 update)
              </Text>
            ) : null}
          </View>
        ) : null}

        <ErrorMessage message={error} variant="error" />
        <ErrorMessage message={successMessage} variant="success" />

        {!reviewStep ? (
          <>
            <InputField
              label="Recipient Email (Current Backend Field)"
              placeholder="receiver@example.com"
              value={recipientEmail}
              onChangeText={(text) => {
                setRecipientEmail(text);
                resetIdempotencyKey();
              }}
              keyboardType="email-address"
              autoCapitalize="none"
              leftIcon="mail-outline"
              editable={!submitting}
            />

            <InputField
              label="Amount (₹)"
              placeholder="Enter amount (e.g. 100.00)"
              value={amount}
              onChangeText={(text) => {
                setAmount(text);
                resetIdempotencyKey();
              }}
              keyboardType="decimal-pad"
              leftIcon="cash-outline"
              editable={!submitting}
            />

            <InputField
              label="Description (Optional)"
              placeholder="Payment note"
              value={description}
              onChangeText={(text) => {
                setDescription(text);
                resetIdempotencyKey();
              }}
              leftIcon="chatbubble-ellipses-outline"
              editable={!submitting}
            />

            <PrimaryButton
              title="Review Payment"
              iconName="checkmark-done-outline"
              onPress={handleReviewPayment}
              variant="secondary"
              disabled={submitting}
              style={styles.buttonGap}
            />
          </>
        ) : (
          <>
            <View style={styles.reviewCard}>
              <Text style={styles.reviewTitle}>Review Payment Details</Text>
              <View style={styles.reviewRow}>
                <Text style={styles.reviewLabel}>Recipient</Text>
                <Text style={styles.reviewValue}>{recipientEmail.trim()}</Text>
              </View>
              <View style={styles.reviewRow}>
                <Text style={styles.reviewLabel}>Amount</Text>
                <Text style={styles.reviewAmount}>
                  {formatCurrencyINR(amount)}
                </Text>
              </View>
              <View style={styles.reviewRow}>
                <Text style={styles.reviewLabel}>Note</Text>
                <Text style={styles.reviewValue}>
                  {description.trim() || 'Payment'}
                </Text>
              </View>
              <Text style={styles.pinPendingNote}>
                PIN Verification: Enter your 4 or 6 digit PIN to confirm.
                Backend PIN verification on /transactions/send is Pending –
                Member 2 (PIN is never stored or logged).
              </Text>
            </View>

            <InputField
              label="Enter UPI PIN to Confirm"
              placeholder="4 or 6 numeric digits"
              value={pin}
              onChangeText={(text) => setPin(normalizeDigits(text).slice(0, 6))}
              keyboardType="number-pad"
              maxLength={6}
              leftIcon="lock-closed-outline"
              isSecret
              editable={!submitting}
            />

            {submitting ? (
              <LoadingIndicator message="Processing simulated transfer..." />
            ) : (
              <>
                <PrimaryButton
                  title="Confirm & Pay"
                  iconName="send-outline"
                  onPress={() => void handleConfirmAndPay()}
                  variant="secondary"
                  style={styles.buttonGap}
                />
                <PrimaryButton
                  title="Edit Payment Details"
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
            title="View Transaction History"
            iconName="receipt-outline"
            onPress={() => navigation.navigate('TransactionHistory')}
            variant="primary"
            style={styles.buttonGap}
          />
        ) : null}

        <PrimaryButton
          title="Back to Home"
          iconName="home-outline"
          onPress={() => {
            setPin('');
            navigation.navigate('Home');
          }}
          variant="outline"
          disabled={submitting}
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
  title: {
    ...TYPOGRAPHY.heading,
    marginBottom: SPACING.xs,
  },
  subtitle: {
    ...TYPOGRAPHY.caption,
    marginBottom: SPACING.md,
  },
  handoffBox: {
    backgroundColor: COLORS.primaryLight,
    borderRadius: RADII.md,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  handoffTitle: {
    ...TYPOGRAPHY.subheading,
    fontSize: 15,
    color: COLORS.primaryDark,
  },
  handoffText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.primaryDark,
    marginTop: 2,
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
  pinPendingNote: {
    ...TYPOGRAPHY.caption,
    color: COLORS.warning,
    marginTop: SPACING.sm,
  },
  buttonGap: {
    marginBottom: SPACING.sm,
  },
});
