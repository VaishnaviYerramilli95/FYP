import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '../context/LanguageContext';
import { COLORS, RADII, SPACING, TYPOGRAPHY } from '../utils/theme';

export interface VoiceActionButtonProps {
  mode?: 'speak' | 'listen';
  label?: string;
  textToSpeak?: string;
  onPress?: () => void;
  disabled?: boolean;
  style?: ViewStyle;
}

/**
 * Reusable voice interaction button used across every SwarPay module.
 * - mode="speak": reads `textToSpeak` aloud in the active language (Telugu/English).
 * - mode="listen": invokes `onPress` for voice input / Member 3 STT integration.
 */
export const VoiceActionButton: React.FC<VoiceActionButtonProps> = ({
  mode = 'speak',
  label,
  textToSpeak,
  onPress,
  disabled = false,
  style,
}) => {
  const { t, speak, stopSpeaking } = useLanguage();
  const [isSpeaking, setIsSpeaking] = useState(false);

  const resolvedLabel =
    label ||
    (isSpeaking
      ? t.common.stopVoice
      : mode === 'listen'
        ? t.common.voiceInputSoon
        : t.common.listenInstructions);

  const handlePress = async () => {
    if (disabled) {
      return;
    }

    if (mode === 'speak' && textToSpeak) {
      if (isSpeaking) {
        await stopSpeaking();
        setIsSpeaking(false);
        return;
      }
      setIsSpeaking(true);
      await speak(textToSpeak, () => setIsSpeaking(false));
      return;
    }

    onPress?.();
  };

  const iconName: keyof typeof Ionicons.glyphMap =
    isSpeaking
      ? 'stop-circle-outline'
      : mode === 'listen'
        ? 'mic'
        : 'volume-high-outline';

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={() => void handlePress()}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={resolvedLabel}
      style={[
        styles.container,
        mode === 'listen' ? styles.listenVariant : styles.speakVariant,
        isSpeaking ? styles.activeState : null,
        disabled ? styles.disabled : null,
        style,
      ]}
    >
      <View style={styles.iconBadge}>
        <Ionicons
          name={iconName}
          size={22}
          color={mode === 'listen' ? COLORS.textOnPrimary : COLORS.primaryDark}
        />
      </View>
      <Text
        style={[
          styles.label,
          mode === 'listen' ? styles.listenText : styles.speakText,
        ]}
      >
        {resolvedLabel}
      </Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
    borderRadius: RADII.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderWidth: 1.5,
  },
  speakVariant: {
    backgroundColor: COLORS.primaryLight,
    borderColor: COLORS.primary,
  },
  listenVariant: {
    backgroundColor: COLORS.secondary,
    borderColor: COLORS.secondaryDark,
  },
  activeState: {
    borderWidth: 2,
    borderColor: COLORS.secondaryDark,
  },
  disabled: {
    opacity: 0.6,
  },
  iconBadge: {
    marginRight: SPACING.sm,
  },
  label: {
    ...TYPOGRAPHY.subheading,
    fontSize: 16,
    textAlign: 'center',
    flexShrink: 1,
  },
  speakText: {
    color: COLORS.primaryDark,
  },
  listenText: {
    color: COLORS.textOnPrimary,
  },
});
