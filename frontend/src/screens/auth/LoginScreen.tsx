import React, { useCallback, useRef, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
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
import { useLanguage } from '../../context/LanguageContext';
import { parseSpokenMobileNumber } from '../../features/voice/fieldParsers';
import {
  getBiometricCapability,
  getBiometricCredential,
} from '../../services/biometrics';
import { AuthScreenProps } from '../../types';
import { formatPhoneNumberForSpeech } from '../../services/speech';
import { COLORS, RADII, SPACING, TYPOGRAPHY } from '../../utils/theme';
import {
  normalizeDigits,
  validateMobileNumber,
  validatePin,
} from '../../utils/validation';

export const LoginScreen: React.FC<AuthScreenProps<'Login'>> = ({
  navigation,
}) => {
  const { signInWithMobilePin, signInWithBiometric, enterDemoPreview } = useAuth();
  const { language, t, speak, announceError } = useLanguage();

  const [mobile, setMobile] = useState('');
  const [pin, setPin] = useState('');
  const [mobileError, setMobileError] = useState<string | null>(null);
  const [pinError, setPinError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [biometricReady, setBiometricReady] = useState(false);
  const [biometricUnavailable, setBiometricUnavailable] = useState(false);
  const autoPromptedRef = useRef(false);

  const handleBiometricLogin = useCallback(async () => {
    setFormError(null);
    setSuccessMessage(null);
    setSubmitting(true);
    try {
      const result = await signInWithBiometric();
      if (!result.success) {
        setFormError(result.errorMessage || t.biometrics.cancelledOrFailed);
        return;
      }
      setSuccessMessage(t.auth.loginSuccessMessage);
      void speak(t.auth.loginSuccessSpeech);
    } finally {
      setSubmitting(false);
    }
  }, [signInWithBiometric, speak, t.auth.loginSuccessMessage, t.auth.loginSuccessSpeech, t.biometrics.cancelledOrFailed]);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      async function checkBiometricLogin() {
        const [capability, stored] = await Promise.all([
          getBiometricCapability(),
          getBiometricCredential(),
        ]);
        if (!active) {
          return;
        }
        const hwUnavailable = !capability.isWeb && (!capability.available || !capability.enrolled);
        setBiometricUnavailable(hwUnavailable);
        const ready = Boolean(capability.available && capability.enrolled && !capability.isWeb && stored);
        setBiometricReady(ready);
        if (stored?.phone) {
          setMobile((prev) => prev || stored.phone);
        }
        if (ready && !autoPromptedRef.current) {
          autoPromptedRef.current = true;
          void handleBiometricLogin();
        }
      }
      void checkBiometricLogin();
      return () => {
        active = false;
      };
    }, [handleBiometricLogin])
  );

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
    if (submitting) {
      return;
    }

    const nextMobileError = validateMobileNumber(mobile, t.validation);
    const nextPinError = validatePin(pin, t.validation);

    setMobileError(nextMobileError);
    setPinError(nextPinError);
    setFormError(null);
    setSuccessMessage(null);

    if (nextMobileError || nextPinError) {
      const firstError = nextMobileError || nextPinError;
      if (firstError) {
        void announceError(firstError, undefined, { force: true });
      }
      return;
    }

    setSubmitting(true);
    try {
      const result = await signInWithMobilePin({
        phone: mobile,
        pin,
      });

      setPin('');

      if (!result.success) {
        setFormError(result.errorMessage || t.auth.loginFailedError);
        return;
      }

      setSuccessMessage(t.auth.loginSuccessMessage);
      void speak(t.auth.loginSuccessSpeech);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScreenContainer>
      <View style={styles.brandHeader}>
        <View style={styles.logoCircle}>
          <Ionicons name="mic" size={34} color={COLORS.textOnPrimary} />
        </View>
        <Text style={styles.brandTitle}>{t.common.appName}</Text>
        <Text style={styles.brandSubtitle}>{t.common.appTagline}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>{t.auth.loginTitle}</Text>
        <Text style={styles.cardSubtitle}>{t.auth.loginSubtitle}</Text>

        <VoiceActionButton
          mode="speak"
          label={t.common.listenInstructions}
          textToSpeak={t.auth.loginVoicePrompt}
          style={styles.voiceGap}
        />

        <ErrorMessage message={formError} variant="error" />
        <ErrorMessage message={successMessage} variant="success" />

        <InputField
          label={t.auth.mobileLabel}
          placeholder={t.auth.mobilePlaceholder}
          value={mobile}
          onChangeText={handleMobileChange}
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
              readback: `${t.auth.mobileLabel}: ${formatPhoneNumberForSpeech(parsed, language)}`,
            };
          }}
          onVoiceValue={handleMobileChange}
          formatReadback={(val) =>
            `${t.auth.mobileLabel}: ${formatPhoneNumberForSpeech(val, language)}`
          }
        />

        <InputField
          label={t.auth.pinLabel}
          placeholder={t.auth.pinPlaceholder}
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
          <LoadingIndicator message={t.auth.verifyingLogin} />
        ) : (
          <>
            <PrimaryButton
              title={t.auth.loginButton}
              iconName="log-in-outline"
              onPress={() => void handleLogin()}
              variant="primary"
            />
            {biometricReady ? (
              <PrimaryButton
                title={t.biometrics.loginButton}
                iconName="finger-print-outline"
                onPress={() => void handleBiometricLogin()}
                variant="secondary"
                style={styles.biometricBtn}
              />
            ) : biometricUnavailable ? (
              <Text style={styles.biometricNote}>
                {t.biometrics.unavailableNotice}
              </Text>
            ) : null}
          </>
        )}

        <TouchableOpacity
          style={styles.registerLink}
          onPress={() => navigation.navigate('Register')}
          disabled={submitting}
          accessibilityRole="button"
        >
          <Text style={styles.registerLinkText}>
            {t.auth.newUserLinkPrefix}{' '}
            <Text style={styles.registerLinkBold}>
              {t.auth.newUserLinkAction}
            </Text>
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.demoCard}>
        <Text style={styles.demoInfo}>{t.welcome.demoPreviewHint}</Text>
        <PrimaryButton
          title={t.welcome.demoPreviewButton}
          iconName="eye-outline"
          onPress={() => enterDemoPreview(false)}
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
    paddingTop: SPACING.sm,
    marginBottom: SPACING.md,
  },
  logoCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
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
    ...TYPOGRAPHY.caption,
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
    marginBottom: 4,
  },
  cardSubtitle: {
    ...TYPOGRAPHY.caption,
    marginBottom: SPACING.md,
  },
  voiceGap: {
    marginBottom: SPACING.md,
  },
  biometricBtn: {
    marginTop: SPACING.sm,
  },
  biometricNote: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: SPACING.sm,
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
    marginTop: SPACING.md,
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
