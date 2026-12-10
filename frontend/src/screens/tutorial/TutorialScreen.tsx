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
  'qr-code-outline',
  'send-outline',
  'wallet-outline',
  'receipt-outline',
  'mic-outline',
  'chatbubbles-outline',
  'language-outline',
];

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
    void speak(currentStep.voiceText);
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
            size={56}
            color={COLORS.textOnPrimary}
          />
        </View>

        <Text style={styles.stepTitle}>{currentStep.title}</Text>
        <Text style={styles.stepDescription}>{currentStep.description}</Text>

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
    width: 108,
    height: 108,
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
