import React, { useState } from 'react';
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
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleSend = async () => {
    setError(null);
    setSuccessMessage(null);

    if (isDemoPreview || !isAuthenticated) {
      setError(
        'Demo Preview Mode: Cannot submit a transfer without an authenticated backend session.'
      );
      return;
    }

    if (!recipientEmail.trim() || !recipientEmail.includes('@')) {
      setError(
        'Current backend POST /transactions/send requires a valid receiver_email. Mobile/UPI recipient support is Pending – Member 2.'
      );
      return;
    }

    const numericAmount = Number.parseFloat(amount);
    if (Number.isNaN(numericAmount) || numericAmount <= 0) {
      setError('Enter a valid amount greater than 0.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await transactionService.sendMoney({
        receiver_email: recipientEmail.trim().toLowerCase(),
        amount: numericAmount.toFixed(2),
        description: description.trim() || 'Payment',
        idempotency_key: generateUuidV4(),
      });
      setSuccessMessage(
        `${response.message} (ID: ${response.transaction_id}, Amount: ₹${response.amount})`
      );
      setAmount('');
      setDescription('');
    } catch (err) {
      const apiErr = err as ApiError;
      setError(apiErr.message || 'Transfer failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScreenContainer>
      <View style={styles.card}>
        <Text style={styles.title}>Send Money</Text>
        <Text style={styles.subtitle}>
          Simulated UPI transfer. Backend currently accepts receiver email
          (mobile/QR recipient lookup is Pending – Member 2 & Member 4).
        </Text>

        <ErrorMessage message={error} variant="error" />
        <ErrorMessage message={successMessage} variant="success" />

        <InputField
          label="Recipient Email (Current Backend Field)"
          placeholder="receiver@example.com"
          value={recipientEmail}
          onChangeText={setRecipientEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          leftIcon="mail-outline"
          editable={!submitting}
        />

        <InputField
          label="Amount (₹)"
          placeholder="Enter amount (e.g. 100.00)"
          value={amount}
          onChangeText={setAmount}
          keyboardType="decimal-pad"
          leftIcon="cash-outline"
          editable={!submitting}
        />

        <InputField
          label="Note (Optional)"
          placeholder="Payment note"
          value={description}
          onChangeText={setDescription}
          leftIcon="chatbubble-ellipses-outline"
          editable={!submitting}
        />

        {submitting ? (
          <LoadingIndicator message="Sending simulated transfer..." />
        ) : (
          <PrimaryButton
            title="Send Money"
            iconName="send-outline"
            onPress={handleSend}
            variant="secondary"
            style={styles.buttonGap}
          />
        )}

        <PrimaryButton
          title="Back to Home"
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
  title: {
    ...TYPOGRAPHY.heading,
    marginBottom: SPACING.xs,
  },
  subtitle: {
    ...TYPOGRAPHY.caption,
    marginBottom: SPACING.md,
  },
  buttonGap: {
    marginBottom: SPACING.sm,
  },
});
