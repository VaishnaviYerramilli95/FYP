import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import {
  PrimaryButton,
  ScreenContainer,
  VoiceActionButton,
} from '../../components';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { getApiBaseUrl, isApiConfigured } from '../../services/api';
import { AppScreenProps } from '../../types';
import { COLORS, RADII, SPACING, TYPOGRAPHY } from '../../utils/theme';

export const SettingsScreen: React.FC<AppScreenProps<'Settings'>> = ({
  navigation,
}) => {
  const { signOut } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const apiConfigured = isApiConfigured();
  const baseUrl = getApiBaseUrl();

  const apiStatusText = apiConfigured
    ? `${t.settings.configuredPrefix} (${baseUrl})`
    : t.settings.notConfigured;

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

        <View style={styles.infoRow}>
          <Text style={styles.label}>{t.settings.backendConfigLabel}</Text>
          <Text style={styles.value}>{apiStatusText}</Text>
        </View>
      </View>

      <VoiceActionButton
        mode="speak"
        label={t.settings.readSettingsAloud}
        textToSpeak={`${t.settings.languageLabel}: ${
          language === 'te' ? t.common.telugu : t.common.english
        }`}
        style={styles.buttonGap}
      />

      <PrimaryButton
        title={t.settings.openTutorialButton}
        iconName="school-outline"
        onPress={() => navigation.navigate('Tutorial')}
        variant="primary"
        style={styles.buttonGap}
      />

      <PrimaryButton
        title={t.settings.openHelpButton}
        iconName="chatbubbles-outline"
        onPress={() => navigation.navigate('Help')}
        variant="secondary"
        style={styles.buttonGap}
      />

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
  infoRow: {
    paddingVertical: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  label: {
    ...TYPOGRAPHY.caption,
    marginBottom: SPACING.xs,
  },
  value: {
    ...TYPOGRAPHY.body,
    fontWeight: '600',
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
    backgroundColor: COLORS.surface,
  },
  langBtnActive: {
    backgroundColor: COLORS.primary,
  },
  langBtnText: {
    ...TYPOGRAPHY.subheading,
    fontSize: 15,
    color: COLORS.primary,
  },
  langBtnTextActive: {
    color: COLORS.textOnPrimary,
  },
  buttonGap: {
    marginBottom: SPACING.sm,
  },
});
