import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  PrimaryButton,
  ScreenContainer,
  VoiceActionButton,
} from '../../components';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { AuthScreenProps } from '../../types';
import { COLORS, RADII, SPACING, TYPOGRAPHY } from '../../utils/theme';

export const WelcomeScreen: React.FC<AuthScreenProps<'Welcome'>> = ({
  navigation,
}) => {
  const { language, setLanguage, t } = useLanguage();
  const { enterDemoPreview } = useAuth();

  return (
    <ScreenContainer>
      <View style={styles.languageBar}>
        <Text style={styles.languageLabel}>{t.welcome.selectLanguage}</Text>
        <View style={styles.languageSwitchRow}>
          <TouchableOpacity
            onPress={() => void setLanguage('te')}
            accessibilityRole="button"
            accessibilityLabel={t.common.telugu}
            style={[
              styles.langPill,
              language === 'te' ? styles.langPillActive : null,
            ]}
          >
            <Text
              style={[
                styles.langText,
                language === 'te' ? styles.langTextActive : null,
              ]}
            >
              {t.common.telugu}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => void setLanguage('en')}
            accessibilityRole="button"
            accessibilityLabel={t.common.english}
            style={[
              styles.langPill,
              language === 'en' ? styles.langPillActive : null,
            ]}
          >
            <Text
              style={[
                styles.langText,
                language === 'en' ? styles.langTextActive : null,
              ]}
            >
              {t.common.english}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.heroCard}>
        <View style={styles.logoCircle}>
          <Ionicons name="mic" size={42} color={COLORS.textOnPrimary} />
        </View>
        <Text style={styles.brandTitle}>{t.common.appName}</Text>
        <Text style={styles.welcomeTitle}>{t.welcome.title}</Text>
        <Text style={styles.welcomeSubtitle}>{t.welcome.subtitle}</Text>
        <Text style={styles.welcomeDescription}>{t.welcome.description}</Text>

        <VoiceActionButton
          mode="speak"
          label={t.common.listenInstructions}
          textToSpeak={t.welcome.voiceInstructions}
          style={styles.voiceBtn}
        />
      </View>

      <View style={styles.optionsCard}>
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => navigation.navigate('Register')}
          accessibilityRole="button"
          accessibilityLabel={t.welcome.newUserTitle}
          style={[styles.choiceButton, styles.registerChoice]}
        >
          <View style={styles.choiceIconCircle}>
            <Ionicons
              name="person-add-outline"
              size={30}
              color={COLORS.textOnPrimary}
            />
          </View>
          <View style={styles.choiceTextBlock}>
            <Text style={styles.choiceTitleLight}>{t.welcome.newUserTitle}</Text>
            <Text style={styles.choiceSubLight}>
              {t.welcome.newUserSubtitle}
            </Text>
          </View>
          <Ionicons
            name="chevron-forward"
            size={24}
            color={COLORS.textOnPrimary}
          />
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => navigation.navigate('Login')}
          accessibilityRole="button"
          accessibilityLabel={t.welcome.existingUserTitle}
          style={[styles.choiceButton, styles.loginChoice]}
        >
          <View style={[styles.choiceIconCircle, styles.loginIconBg]}>
            <Ionicons
              name="log-in-outline"
              size={30}
              color={COLORS.primary}
            />
          </View>
          <View style={styles.choiceTextBlock}>
            <Text style={styles.choiceTitleDark}>
              {t.welcome.existingUserTitle}
            </Text>
            <Text style={styles.choiceSubDark}>
              {t.welcome.existingUserSubtitle}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={24} color={COLORS.primary} />
        </TouchableOpacity>
      </View>

      <View style={styles.demoCard}>
        <Text style={styles.demoHint}>{t.welcome.demoPreviewHint}</Text>
        <PrimaryButton
          title={t.welcome.demoPreviewButton}
          iconName="eye-outline"
          onPress={() => enterDemoPreview(false)}
          variant="outline"
        />
      </View>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  languageBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  languageLabel: {
    ...TYPOGRAPHY.subheading,
    fontSize: 16,
  },
  languageSwitchRow: {
    flexDirection: 'row',
    gap: SPACING.xs,
  },
  langPill: {
    minHeight: 44,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: RADII.full,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.surface,
    justifyContent: 'center',
  },
  langPillActive: {
    backgroundColor: COLORS.primary,
  },
  langText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.primary,
  },
  langTextActive: {
    color: COLORS.textOnPrimary,
  },
  heroCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: SPACING.lg,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  logoCircle: {
    width: 80,
    height: 80,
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
  welcomeTitle: {
    ...TYPOGRAPHY.heading,
    textAlign: 'center',
    marginTop: SPACING.xs,
  },
  welcomeSubtitle: {
    ...TYPOGRAPHY.subheading,
    fontSize: 16,
    color: COLORS.secondaryDark,
    textAlign: 'center',
    marginTop: 4,
  },
  welcomeDescription: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: SPACING.sm,
    marginBottom: SPACING.md,
  },
  voiceBtn: {
    width: '100%',
  },
  optionsCard: {
    gap: SPACING.md,
    marginBottom: SPACING.lg,
  },
  choiceButton: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADII.lg,
    padding: SPACING.md,
    minHeight: 88,
  },
  registerChoice: {
    backgroundColor: COLORS.secondary,
  },
  loginChoice: {
    backgroundColor: COLORS.surface,
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
  choiceIconCircle: {
    width: 56,
    height: 56,
    borderRadius: RADII.full,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  loginIconBg: {
    backgroundColor: COLORS.primaryLight,
  },
  choiceTextBlock: {
    flex: 1,
    paddingRight: SPACING.xs,
  },
  choiceTitleLight: {
    ...TYPOGRAPHY.subheading,
    color: COLORS.textOnPrimary,
  },
  choiceSubLight: {
    ...TYPOGRAPHY.caption,
    color: COLORS.secondaryLight,
    marginTop: 2,
  },
  choiceTitleDark: {
    ...TYPOGRAPHY.subheading,
    color: COLORS.primaryDark,
  },
  choiceSubDark: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  demoCard: {
    backgroundColor: COLORS.primaryLight,
    borderRadius: RADII.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  demoHint: {
    ...TYPOGRAPHY.caption,
    color: COLORS.primaryDark,
    marginBottom: SPACING.sm,
  },
});
