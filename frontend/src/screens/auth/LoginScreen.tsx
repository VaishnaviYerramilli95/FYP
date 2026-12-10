import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  ErrorMessage,
  InputField,
  LoadingIndicator,
  PrimaryButton,
  ScreenContainer,
} from '../../components';
import { useAuth } from '../../context/AuthContext';
import { AuthScreenProps } from '../../types';
import { COLORS, RADII, SPACING, TYPOGRAPHY } from '../../utils/theme';
import {
  normalizeDigits,
  validateMobileNumber,
  validatePin,
} from '../../utils/validation';

export const LoginScreen: React.FC<AuthScreenProps<'Login'>> = ({
  navigation,
}) => {
  const { signInWithMobilePin, enterDemoPreview } = useAuth();

  const [mobile, setMobile] = useState('');
  const [pin, setPin] = useState('');
  const [mobileError, setMobileError] = useState<string | null>(null);
  const [pinError, setPinError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleMobileChange = (value: string) => {
    setMobile(normalizeDigits(value).slice(0, 10));
    if (mobileError) setMobileError(null);
    if (formError) setFormError(null);
  };

  const handlePinChange = (value: string) => {
    setPin(normalizeDigits(value).slice(0, 6));
    if (pinError) setPinError(null);
    if (formError) setFormError(null);
  };

  const handleLogin = async () => {
    const nextMobileError = validateMobileNumber(mobile);
    const nextPinError = validatePin(pin);

    setMobileError(nextMobileError);
    setPinError(nextPinError);
    setFormError(null);

    if (nextMobileError || nextPinError) {
      return;
    }

    setSubmitting(true);
    try {
      const result = await signInWithMobilePin({
        phone: mobile,
        pin,
      });

      if (!result.success) {
        setFormError(result.errorMessage || 'Login could not be completed.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScreenContainer>
      <View style={styles.brandHeader}>
        <View style={styles.logoCircle}>
          <Ionicons name="mic" size={36} color={COLORS.textOnPrimary} />
        </View>
        <Text style={styles.brandTitle}>SwarPay</Text>
        <Text style={styles.brandSubtitle}>
          Voice-First UPI Payment Assistant
        </Text>
        <Text style={styles.teluguSubtitle}>
          స్వర్‌పే • సులభమైన వాయిస్ చెల్లింపులు
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Login with Mobile & PIN</Text>

        <ErrorMessage message={formError} variant="error" />

        <InputField
          label="Mobile Number"
          placeholder="Enter 10-digit mobile number"
          value={mobile}
          onChangeText={handleMobileChange}
          keyboardType="phone-pad"
          maxLength={10}
          leftIcon="call-outline"
          error={mobileError}
          editable={!submitting}
        />

        <InputField
          label="UPI PIN"
          placeholder="Enter 4 or 6 digit PIN"
          value={pin}
          onChangeText={handlePinChange}
          keyboardType="number-pad"
          maxLength={6}
          leftIcon="lock-closed-outline"
          isSecret
          error={pinError}
          editable={!submitting}
        />

        {submitting ? (
          <LoadingIndicator message="Verifying with SwarPay server..." />
        ) : (
          <PrimaryButton
            title="Login"
            iconName="log-in-outline"
            onPress={handleLogin}
            variant="primary"
          />
        )}

        <TouchableOpacity
          style={styles.registerLink}
          onPress={() => navigation.navigate('Register')}
          disabled={submitting}
          accessibilityRole="button"
        >
          <Text style={styles.registerLinkText}>
            New to SwarPay?{' '}
            <Text style={styles.registerLinkBold}>Register Here</Text>
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.demoCard}>
        <Text style={styles.demoInfo}>
          UI Preview: Backend currently expects email + password. You can inspect
          the common Home and placeholder screens without faking login.
        </Text>
        <PrimaryButton
          title="Preview App Screens (Demo Mode)"
          iconName="eye-outline"
          onPress={enterDemoPreview}
          variant="outline"
          disabled={submitting}
        />
      </View>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  brandHeader: {
    alignItems: 'center',
    marginTop: SPACING.md,
    marginBottom: SPACING.lg,
  },
  logoCircle: {
    width: 72,
    height: 72,
    borderRadius: RADII.full,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.sm,
  },
  brandTitle: {
    ...TYPOGRAPHY.title,
    color: COLORS.primary,
  },
  brandSubtitle: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  teluguSubtitle: {
    ...TYPOGRAPHY.caption,
    color: COLORS.secondaryDark,
    marginTop: 2,
    textAlign: 'center',
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardTitle: {
    ...TYPOGRAPHY.heading,
    marginBottom: SPACING.md,
  },
  registerLink: {
    marginTop: SPACING.lg,
    alignItems: 'center',
    paddingVertical: SPACING.sm,
  },
  registerLinkText: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
  },
  registerLinkBold: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  demoCard: {
    marginTop: SPACING.lg,
    backgroundColor: COLORS.primaryLight,
    borderRadius: RADII.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  demoInfo: {
    ...TYPOGRAPHY.caption,
    color: COLORS.primaryDark,
    marginBottom: SPACING.sm,
  },
});
