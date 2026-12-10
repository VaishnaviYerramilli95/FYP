import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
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
  validateConfirmPin,
  validateFullName,
  validateMobileNumber,
  validatePin,
} from '../../utils/validation';

export const RegisterScreen: React.FC<AuthScreenProps<'Register'>> = ({
  navigation,
}) => {
  const { registerWithMobilePin } = useAuth();

  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');

  const [nameError, setNameError] = useState<string | null>(null);
  const [mobileError, setMobileError] = useState<string | null>(null);
  const [pinError, setPinError] = useState<string | null>(null);
  const [confirmPinError, setConfirmPinError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleRegister = async () => {
    const nextNameError = validateFullName(fullName);
    const nextMobileError = validateMobileNumber(mobile);
    const nextPinError = validatePin(pin);
    const nextConfirmPinError = validateConfirmPin(pin, confirmPin);

    setNameError(nextNameError);
    setMobileError(nextMobileError);
    setPinError(nextPinError);
    setConfirmPinError(nextConfirmPinError);
    setFormError(null);

    if (
      nextNameError ||
      nextMobileError ||
      nextPinError ||
      nextConfirmPinError
    ) {
      return;
    }

    setSubmitting(true);
    try {
      const result = await registerWithMobilePin({
        full_name: fullName.trim(),
        phone: mobile,
        pin,
      });

      if (!result.success) {
        setFormError(
          result.errorMessage || 'Registration could not be completed.'
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <Text style={styles.title}>Create SwarPay Account</Text>
        <Text style={styles.subtitle}>
          Enter your name, mobile number, and set a secret PIN.
        </Text>
      </View>

      <View style={styles.card}>
        <ErrorMessage message={formError} variant="error" />

        <InputField
          label="Full Name"
          placeholder="Enter your full name"
          value={fullName}
          onChangeText={(text) => {
            setFullName(text);
            if (nameError) setNameError(null);
            if (formError) setFormError(null);
          }}
          leftIcon="person-outline"
          error={nameError}
          editable={!submitting}
        />

        <InputField
          label="Mobile Number"
          placeholder="Enter 10-digit mobile number"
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
        />

        <InputField
          label="Create PIN"
          placeholder="4 or 6 numeric digits"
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
          label="Confirm PIN"
          placeholder="Re-enter your PIN"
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

        <View style={styles.noteBox}>
          <Text style={styles.noteText}>
            Note: Personal or Business account type is selected explicitly later
            when linking a bank account.
          </Text>
        </View>

        {submitting ? (
          <LoadingIndicator message="Creating your account..." />
        ) : (
          <PrimaryButton
            title="Register"
            iconName="person-add-outline"
            onPress={handleRegister}
            variant="secondary"
          />
        )}

        <TouchableOpacity
          style={styles.loginLink}
          onPress={() => navigation.goBack()}
          disabled={submitting}
          accessibilityRole="button"
        >
          <Text style={styles.loginLinkText}>
            Already registered?{' '}
            <Text style={styles.loginLinkBold}>Back to Login</Text>
          </Text>
        </TouchableOpacity>
      </View>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  header: {
    marginBottom: SPACING.md,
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
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  noteBox: {
    backgroundColor: COLORS.primaryLight,
    borderRadius: RADII.sm,
    padding: SPACING.sm,
    marginBottom: SPACING.md,
  },
  noteText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.primaryDark,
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
});
