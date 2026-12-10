import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  ErrorMessage,
  LoadingIndicator,
  PrimaryButton,
  ScreenContainer,
} from '../../components';
import { useAuth } from '../../context/AuthContext';
import { AppScreenProps } from '../../types';
import { COLORS, RADII, SPACING, TYPOGRAPHY } from '../../utils/theme';

export const BalanceScreen: React.FC<AppScreenProps<'Balance'>> = ({
  navigation,
}) => {
  const { isAuthenticated, isDemoPreview } = useAuth();
  const [balanceRevealed, setBalanceRevealed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const handleRevealBalance = async () => {
    if (loading) {
      return;
    }

    setLoading(true);
    setError(null);
    setStatusMessage(null);

    try {
      if (isDemoPreview || !isAuthenticated) {
        setError(
          'Balance enquiry will be available after backend integration. Sign in with a verified account once Member 2 implements the balance endpoint.'
        );
        return;
      }

      // Future integration point:
      // 1. Verify UPI PIN via Member 2's PIN verification API.
      // 2. Fetch live balance from Member 2's dedicated balance enquiry endpoint.
      setStatusMessage(
        'Balance enquiry will be available after backend integration. Dedicated PIN-protected balance API is Pending – Member 2.'
      );
    } catch {
      setError('Unable to check balance right now. Please retry.');
    } finally {
      setLoading(false);
    }
  };

  const handleHideBalance = () => {
    setBalanceRevealed(false);
    setError(null);
    setStatusMessage(null);
  };

  return (
    <ScreenContainer>
      <View style={styles.card}>
        <View style={styles.iconCircle}>
          <Ionicons name="wallet-outline" size={44} color={COLORS.primary} />
        </View>
        <Text style={styles.title}>Check Balance</Text>
        <Text style={styles.subtitle}>
          Your balance stays hidden by default for privacy.
        </Text>

        <View style={styles.balanceBox}>
          <Text style={styles.balanceLabel}>Account Balance</Text>
          <Text style={styles.balanceValue}>
            {balanceRevealed ? 'Unavailable' : '₹ ••••••'}
          </Text>
          <Text style={styles.balanceHint}>
            Balance enquiry will be available after backend integration.
          </Text>
        </View>
      </View>

      <ErrorMessage message={error} variant="error" />
      <ErrorMessage message={statusMessage} variant="warning" />

      {loading ? (
        <LoadingIndicator message="Checking balance with SwarPay server..." />
      ) : (
        <View>
          {error ? (
            <PrimaryButton
              title="Retry"
              iconName="refresh-outline"
              onPress={() => void handleRevealBalance()}
              variant="secondary"
              style={styles.buttonGap}
            />
          ) : (
            <PrimaryButton
              title={balanceRevealed ? 'Hide Balance' : 'Tap to Reveal Balance'}
              iconName={balanceRevealed ? 'eye-off-outline' : 'eye-outline'}
              onPress={
                balanceRevealed
                  ? handleHideBalance
                  : () => void handleRevealBalance()
              }
              variant="secondary"
              style={styles.buttonGap}
            />
          )}
        </View>
      )}

      <PrimaryButton
        title="Back to Home"
        iconName="home-outline"
        onPress={() => navigation.navigate('Home')}
        variant="outline"
      />
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: SPACING.lg,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  iconCircle: {
    width: 84,
    height: 84,
    borderRadius: RADII.full,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  title: {
    ...TYPOGRAPHY.heading,
    marginBottom: SPACING.xs,
  },
  subtitle: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: SPACING.md,
  },
  balanceBox: {
    width: '100%',
    backgroundColor: COLORS.primaryLight,
    borderRadius: RADII.md,
    padding: SPACING.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  balanceLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.primaryDark,
  },
  balanceValue: {
    ...TYPOGRAPHY.title,
    color: COLORS.primaryDark,
    marginVertical: SPACING.xs,
    letterSpacing: 2,
  },
  balanceHint: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  buttonGap: {
    marginBottom: SPACING.sm,
  },
});
