import React, { useCallback, useState } from 'react';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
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
import {
  BiometricCapability,
  getBiometricCapability,
  getBiometricCredential,
} from '../../services/biometrics';
import { AppScreenProps } from '../../types';
import { COLORS, RADII, SPACING, TYPOGRAPHY } from '../../utils/theme';
import { normalizeDigits, validatePin } from '../../utils/validation';

export const SettingsScreen: React.FC<AppScreenProps<'Settings'>> = ({
  navigation,
}) => {
  const {
    isAuthenticated,
    isDemoPreview,
    profile,
    session,
    enableBiometricLogin,
    disableBiometricLogin,
    signOut,
  } = useAuth();
  const { language, setLanguage, t } = useLanguage();

  const [capability, setCapability] = useState<BiometricCapability | null>(null);
  const [hasLocalToken, setHasLocalToken] = useState(false);
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [bioLoading, setBioLoading] = useState(false);
  const [bioError, setBioError] = useState<string | null>(null);
  const [bioSuccess, setBioSuccess] = useState<string | null>(null);

  const canUseBiometrics = Boolean(
    capability?.available && capability?.enrolled && !capability?.isWeb
  );
  const biometricEnabled = Boolean(
    (profile?.biometric_enabled ?? session?.biometricEnabled) &&
      canUseBiometrics &&
      hasLocalToken
  );

  useFocusEffect(
    useCallback(() => {
      let active = true;
      void Promise.all([
        getBiometricCapability(),
        getBiometricCredential(),
      ]).then(([cap, cred]) => {
        if (active) {
          setCapability(cap);
          setHasLocalToken(Boolean(cred));
        }
      });
      return () => {
        active = false;
      };
    }, [])
  );

  const handleEnableBiometrics = async () => {
    if (bioLoading) {
      return;
    }
    setBioError(null);
    setBioSuccess(null);

    const pinErr = validatePin(pinInput, t.validation);
    if (pinErr) {
      setBioError(pinErr);
      return;
    }

    const submittedPin = pinInput;
    setPinInput('');
    setBioLoading(true);
    try {
      const res = await enableBiometricLogin(submittedPin);
      if (!res.success) {
        setBioError(res.errorMessage || t.biometrics.cancelledOrFailed);
        return;
      }
      setHasLocalToken(true);
      setPinModalOpen(false);
      setBioSuccess(t.biometrics.enrollSuccess);
    } finally {
      setBioLoading(false);
    }
  };

  const handleDisableBiometrics = async () => {
    if (bioLoading) {
      return;
    }
    setBioError(null);
    setBioSuccess(null);
    setBioLoading(true);
    try {
      const res = await disableBiometricLogin();
      if (!res.success) {
        setBioError(res.errorMessage || t.common.unexpectedError);
        return;
      }
      setHasLocalToken(false);
      setBioSuccess(t.biometrics.disableSuccess);
    } finally {
      setBioLoading(false);
    }
  };

  return (
    <ScreenContainer>
      <View style={styles.card}>
        <Text style={styles.title}>{t.settings.screenTitle}</Text>

        <View style={styles.infoRow}>
          <Text style={styles.label}>{t.settings.languageLabel}</Text>
          <View style={styles.langRow}>
            <TouchableOpacity
              onPress={() => void setLanguage('te')}
              accessibilityRole="button"
              style={[
                styles.langBtn,
                language === 'te' ? styles.langBtnActive : null,
              ]}
            >
              <Text
                style={[
                  styles.langBtnText,
                  language === 'te' ? styles.langBtnTextActive : null,
                ]}
              >
                {t.common.telugu}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => void setLanguage('en')}
              accessibilityRole="button"
              style={[
                styles.langBtn,
                language === 'en' ? styles.langBtnActive : null,
              ]}
            >
              <Text
                style={[
                  styles.langBtnText,
                  language === 'en' ? styles.langBtnTextActive : null,
                ]}
              >
                {t.common.english}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {isAuthenticated && !isDemoPreview ? (
        <View style={styles.card}>
          <View style={styles.bioHeader}>
            <Ionicons
              name="finger-print-outline"
              size={26}
              color={COLORS.primary}
            />
            <Text style={styles.sectionTitle}>{t.biometrics.sectionTitle}</Text>
          </View>

          <ErrorMessage message={bioError} variant="error" />
          <ErrorMessage message={bioSuccess} variant="success" />

          {!canUseBiometrics ? (
            <Text style={styles.bioHint}>{t.biometrics.unavailableNotice}</Text>
          ) : (
            <>
              <Text style={styles.bioStatus}>
                {biometricEnabled
                  ? t.biometrics.enabledStatus
                  : t.biometrics.disabledStatus}
              </Text>

              {bioLoading ? (
                <LoadingIndicator message={t.common.loading} />
              ) : biometricEnabled ? (
                <PrimaryButton
                  title={t.biometrics.disableButton}
                  iconName="close-circle-outline"
                  onPress={() => void handleDisableBiometrics()}
                  variant="outline"
                />
              ) : (
                <PrimaryButton
                  title={t.biometrics.enableButton}
                  iconName="finger-print-outline"
                  onPress={() => {
                    setBioError(null);
                    setBioSuccess(null);
                    setPinModalOpen(true);
                  }}
                  variant="secondary"
                />
              )}
            </>
          )}
        </View>
      ) : null}

      <VoiceActionButton
        mode="speak"
        label={t.settings.readSettingsAloud}
        textToSpeak={`${t.settings.languageLabel}: ${
          language === 'te' ? t.common.telugu : t.common.english
        }`}
        style={styles.buttonGap}
      />

      <PrimaryButton
        title={t.settings.openProfileButton}
        iconName="person-outline"
        onPress={() => navigation.navigate('Profile')}
        variant="primary"
        style={styles.buttonGap}
      />

      <PrimaryButton
        title={t.settings.openTutorialButton}
        iconName="school-outline"
        onPress={() => navigation.navigate('Tutorial')}
        variant="secondary"
        style={styles.buttonGap}
      />

      <PrimaryButton
        title={t.settings.openHelpButton}
        iconName="chatbubbles-outline"
        onPress={() => navigation.navigate('Help')}
        variant="secondary"
        style={styles.buttonGap}
      />

      <View style={styles.aboutCard}>
        <Text style={styles.aboutTitle}>{t.settings.aboutTitle}</Text>
        <Text style={styles.aboutLabel}>{t.settings.aboutProjectLabel}</Text>
        <Text style={styles.aboutValue}>{t.settings.aboutProjectValue}</Text>
        <Text style={styles.aboutDisclosure}>{t.settings.aboutDisclosure}</Text>
      </View>

      <PrimaryButton
        title={t.common.logout}
        iconName="log-out-outline"
        onPress={() => void signOut()}
        variant="danger"
        style={styles.buttonGap}
      />

      <PrimaryButton
        title={t.common.backToHome}
        iconName="home-outline"
        onPress={() => navigation.navigate('Home')}
        variant="outline"
      />

      <Modal visible={pinModalOpen} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{t.biometrics.sectionTitle}</Text>
            <Text style={styles.modalBody}>{t.biometrics.enterPinToEnable}</Text>
            <ErrorMessage message={bioError} variant="error" />
            <InputField
              label={t.auth.pinLabel}
              placeholder={t.auth.pinPlaceholder}
              value={pinInput}
              onChangeText={(text) => setPinInput(normalizeDigits(text).slice(0, 6))}
              keyboardType="number-pad"
              maxLength={6}
              leftIcon="lock-closed-outline"
              isSecret
              editable={!bioLoading}
            />
            {bioLoading ? (
              <LoadingIndicator message={t.common.loading} />
            ) : (
              <View style={styles.modalActions}>
                <PrimaryButton
                  title={t.common.confirm}
                  onPress={() => void handleEnableBiometrics()}
                  variant="secondary"
                  style={styles.modalBtn}
                />
                <PrimaryButton
                  title={t.common.cancel}
                  onPress={() => {
                    setPinInput('');
                    setPinModalOpen(false);
                  }}
                  variant="outline"
                  style={styles.modalBtn}
                />
              </View>
            )}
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
    marginBottom: SPACING.md,
  },
  title: {
    ...TYPOGRAPHY.heading,
    marginBottom: SPACING.md,
  },
  sectionTitle: {
    ...TYPOGRAPHY.subheading,
    color: COLORS.primaryDark,
  },
  bioHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  bioStatus: {
    ...TYPOGRAPHY.body,
    color: COLORS.textPrimary,
    marginBottom: SPACING.sm,
  },
  bioHint: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
  },
  infoRow: {
    paddingVertical: SPACING.xs,
  },
  label: {
    ...TYPOGRAPHY.subheading,
    fontSize: 16,
    marginBottom: SPACING.sm,
  },
  langRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  langBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: RADII.md,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  langBtnActive: {
    backgroundColor: COLORS.primary,
  },
  langBtnText: {
    ...TYPOGRAPHY.subheading,
    fontSize: 16,
    color: COLORS.primary,
  },
  langBtnTextActive: {
    color: COLORS.textOnPrimary,
  },
  aboutCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  aboutTitle: {
    ...TYPOGRAPHY.subheading,
    color: COLORS.primaryDark,
    marginBottom: SPACING.xs,
  },
  aboutLabel: {
    ...TYPOGRAPHY.caption,
  },
  aboutValue: {
    ...TYPOGRAPHY.body,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: SPACING.xs,
  },
  aboutDisclosure: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
  },
  buttonGap: {
    marginBottom: SPACING.sm,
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
  },
  modalTitle: {
    ...TYPOGRAPHY.heading,
    marginBottom: SPACING.xs,
  },
  modalBody: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    marginBottom: SPACING.md,
  },
  modalActions: {
    gap: SPACING.sm,
  },
  modalBtn: {
    width: '100%',
  },
});
