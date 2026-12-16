import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  PrimaryButton,
  ScreenContainer,
  VoiceActionButton,
} from '../../components';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { AppScreenProps } from '../../types';
import { COLORS, RADII, SPACING, TYPOGRAPHY } from '../../utils/theme';

const STEP_ICONS: Array<keyof typeof Ionicons.glyphMap> = [
  'sparkles-outline',
  'person-circle-outline',
  'language-outline',
  'qr-code-outline',
  'send-outline',
  'wallet-outline',
  'receipt-outline',
  'chatbubbles-outline',
];

const TutorialVisualPreview: React.FC<{ stepIndex: number }> = ({
  stepIndex,
}) => {
  const { t } = useLanguage();

  if (stepIndex === 0) {
    return (
      <View style={styles.previewBox}>
        <View style={styles.previewPillRow}>
          <View style={styles.previewPrimaryPill}>
            <Text style={styles.previewPillTextLight}>
              {t.welcome.newUserTitle.split('–')[0].trim()}
            </Text>
          </View>
          <View style={styles.previewOutlinePill}>
            <Text style={styles.previewPillTextDark}>
              {t.welcome.existingUserTitle.split('–')[0].trim()}
            </Text>
          </View>
        </View>
      </View>
    );
  }

  if (stepIndex === 1) {
    return (
      <View style={styles.previewBox}>
        <View style={styles.previewRow}>
          <Ionicons name="person-outline" size={20} color={COLORS.primary} />
          <Text style={styles.previewLabel}>{t.common.personal}</Text>
          <View style={styles.previewBadge}>
            <Text style={styles.previewBadgeText}>•••• 4321</Text>
          </View>
        </View>
        <View style={styles.previewRow}>
          <Ionicons name="storefront-outline" size={20} color={COLORS.secondaryDark} />
          <Text style={styles.previewLabel}>{t.common.business}</Text>
          <View style={styles.previewBadgeGreen}>
            <Text style={styles.previewBadgeTextGreen}>{t.accounts.activeBadge}</Text>
          </View>
        </View>
      </View>
    );
  }

  if (stepIndex === 2) {
    return (
      <View style={styles.previewBox}>
        <View style={styles.previewPillRow}>
          <View style={styles.previewPrimaryPill}>
            <Text style={styles.previewPillTextLight}>{t.common.telugu}</Text>
          </View>
          <View style={styles.previewOutlinePill}>
            <Text style={styles.previewPillTextDark}>{t.common.english}</Text>
          </View>
        </View>
      </View>
    );
  }

  if (stepIndex === 3) {
    return (
      <View style={styles.previewBox}>
        <View style={styles.previewQrFrame}>
          <Ionicons name="qr-code" size={44} color={COLORS.primaryDark} />
          <Text style={styles.previewCaption}>{t.home.scanQrTitle}</Text>
        </View>
      </View>
    );
  }

  if (stepIndex === 4) {
    return (
      <View style={styles.previewBox}>
        <View style={styles.previewRow}>
          <Ionicons name="people-outline" size={18} color={COLORS.primary} />
          <Text style={styles.previewLabel}>{t.sendMoney.methodContacts}</Text>
          <Text style={styles.previewAmount}>₹ 250</Text>
        </View>
        <Text style={styles.previewCaption}>
          {t.sendMoney.reviewCardTitle} → {t.auth.pinLabel}
        </Text>
      </View>
    );
  }

  if (stepIndex === 5) {
    return (
      <View style={styles.previewBox}>
        <Text style={styles.previewCaption}>{t.balance.accountBalanceLabel}</Text>
        <Text style={styles.previewBalanceMask}>{t.balance.hiddenValue}</Text>
      </View>
    );
  }

  if (stepIndex === 6) {
    return (
      <View style={styles.previewBox}>
        <View style={styles.previewRow}>
          <Text style={styles.previewIncoming}>+ ₹ 500</Text>
          <Text style={styles.previewBadgeTextGreen}>{t.history.receivedBadge}</Text>
        </View>
        <View style={styles.previewRow}>
          <Text style={styles.previewOutgoing}>- ₹ 120</Text>
          <Text style={styles.previewOutgoing}>{t.history.sentBadge}</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.previewBox}>
      <View style={styles.previewRow}>
        <Ionicons name="chatbubbles-outline" size={20} color={COLORS.primary} />
        <Text style={styles.previewLabel}>{t.home.helpTitle}</Text>
        <Ionicons name="volume-high-outline" size={20} color={COLORS.secondaryDark} />
      </View>
    </View>
  );
};

export const TutorialScreen: React.FC<AppScreenProps<'Tutorial'>> = ({
  navigation,
}) => {
  const { markTutorialCompleted } = useAuth();
  const { t, speak, stopSpeaking } = useLanguage();

  const [stepIndex, setStepIndex] = useState(0);
  const steps = t.tutorial.steps;
  const totalSteps = steps.length;
  const currentStep = steps[stepIndex];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === totalSteps - 1;

  useEffect(() => {
    void speak(currentStep.voiceText, undefined, { source: 'guidance' });
    return () => {
      void stopSpeaking();
    };
  }, [stepIndex, currentStep.voiceText, speak, stopSpeaking]);

  const handleFinishOrSkip = async () => {
    await stopSpeaking();
    await markTutorialCompleted();
    navigation.reset({
      index: 0,
      routes: [{ name: 'Home' }],
    });
  };

  return (
    <ScreenContainer>
      <View style={styles.progressHeader}>
        <Text style={styles.progressText}>
          {t.tutorial.stepPrefix} {stepIndex + 1} {t.tutorial.of} {totalSteps}
        </Text>
        <View style={styles.dotsRow}>
          {steps.map((step, idx) => (
            <View
              key={step.title}
              style={[
                styles.dot,
                idx === stepIndex
                  ? styles.dotActive
                  : idx < stepIndex
                    ? styles.dotCompleted
                    : null,
              ]}
            />
          ))}
        </View>
      </View>

      <View style={styles.illustrationCard}>
        <View style={styles.iconCircle}>
          <Ionicons
            name={STEP_ICONS[stepIndex] || 'help-circle-outline'}
            size={52}
            color={COLORS.textOnPrimary}
          />
        </View>

        <Text style={styles.stepTitle}>{currentStep.title}</Text>
        <Text style={styles.stepDescription}>{currentStep.description}</Text>

        <TutorialVisualPreview stepIndex={stepIndex} />

        <View style={styles.tipBox}>
          <Ionicons
            name="bulb-outline"
            size={20}
            color={COLORS.secondaryDark}
            style={styles.tipIcon}
          />
          <Text style={styles.tipText}>{currentStep.highlightTip}</Text>
        </View>

        <VoiceActionButton
          mode="speak"
          label={t.tutorial.replayVoice}
          textToSpeak={currentStep.voiceText}
          style={styles.voiceBtn}
        />
      </View>

      <View style={styles.navRow}>
        <PrimaryButton
          title={t.tutorial.previous}
          iconName="arrow-back-outline"
          onPress={() => setStepIndex((prev) => Math.max(0, prev - 1))}
          disabled={isFirst}
          variant="outline"
          style={styles.navBtn}
        />

        {isLast ? (
          <PrimaryButton
            title={t.tutorial.finish}
            iconName="checkmark-circle-outline"
            onPress={() => void handleFinishOrSkip()}
            variant="secondary"
            style={styles.navBtn}
          />
        ) : (
          <PrimaryButton
            title={t.tutorial.next}
            iconName="arrow-forward-outline"
            onPress={() =>
              setStepIndex((prev) => Math.min(totalSteps - 1, prev + 1))
            }
            variant="primary"
            style={styles.navBtn}
          />
        )}
      </View>

      <PrimaryButton
        title={t.tutorial.skipTutorial}
        iconName="play-skip-forward-outline"
        onPress={() => void handleFinishOrSkip()}
        variant="outline"
      />
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  progressHeader: {
    marginBottom: SPACING.md,
    alignItems: 'center',
  },
  progressText: {
    ...TYPOGRAPHY.subheading,
    color: COLORS.primaryDark,
    marginBottom: SPACING.xs,
  },
  dotsRow: {
    flexDirection: 'row',
    gap: 6,
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: RADII.full,
    backgroundColor: COLORS.border,
  },
  dotCompleted: {
    backgroundColor: COLORS.secondary,
  },
  dotActive: {
    width: 24,
    backgroundColor: COLORS.primary,
  },
  illustrationCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: SPACING.lg,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    marginBottom: SPACING.lg,
  },
  iconCircle: {
    width: 96,
    height: 96,
    borderRadius: RADII.full,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  stepTitle: {
    ...TYPOGRAPHY.heading,
    textAlign: 'center',
    color: COLORS.primaryDark,
    marginBottom: SPACING.sm,
  },
  stepDescription: {
    ...TYPOGRAPHY.body,
    fontSize: 17,
    lineHeight: 26,
    textAlign: 'center',
    color: COLORS.textPrimary,
    marginBottom: SPACING.md,
  },
  previewBox: {
    width: '100%',
    backgroundColor: COLORS.background,
    borderRadius: RADII.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
    alignItems: 'center',
    gap: SPACING.xs,
  },
  previewPillRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  previewPrimaryPill: {
    backgroundColor: COLORS.primary,
    borderRadius: RADII.full,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
  },
  previewOutlinePill: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.full,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
  },
  previewPillTextLight: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textOnPrimary,
    fontWeight: '700',
  },
  previewPillTextDark: {
    ...TYPOGRAPHY.caption,
    color: COLORS.primaryDark,
    fontWeight: '700',
  },
  previewRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  previewLabel: {
    flex: 1,
    ...TYPOGRAPHY.body,
    fontSize: 15,
    fontWeight: '600',
  },
  previewBadge: {
    backgroundColor: COLORS.primaryLight,
    borderRadius: RADII.sm,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
  },
  previewBadgeText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.primaryDark,
    fontWeight: '700',
  },
  previewBadgeGreen: {
    backgroundColor: COLORS.secondaryLight,
    borderRadius: RADII.sm,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
  },
  previewBadgeTextGreen: {
    ...TYPOGRAPHY.caption,
    color: COLORS.secondaryDark,
    fontWeight: '700',
  },
  previewQrFrame: {
    alignItems: 'center',
    padding: SPACING.xs,
  },
  previewCaption: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 4,
  },
  previewAmount: {
    ...TYPOGRAPHY.subheading,
    color: COLORS.secondaryDark,
  },
  previewBalanceMask: {
    ...TYPOGRAPHY.heading,
    color: COLORS.primaryDark,
    letterSpacing: 2,
  },
  previewIncoming: {
    ...TYPOGRAPHY.subheading,
    color: COLORS.secondaryDark,
  },
  previewOutgoing: {
    ...TYPOGRAPHY.subheading,
    color: COLORS.error,
  },
  tipBox: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.secondaryLight,
    borderRadius: RADII.md,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  tipIcon: {
    marginRight: SPACING.sm,
  },
  tipText: {
    flex: 1,
    ...TYPOGRAPHY.caption,
    color: COLORS.secondaryDark,
    fontWeight: '700',
  },
  voiceBtn: {
    width: '100%',
  },
  navRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  navBtn: {
    flex: 1,
  },
});
