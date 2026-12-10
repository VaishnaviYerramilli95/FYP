import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADII, SPACING, TYPOGRAPHY } from '../../utils/theme';
import { VoiceButtonProps } from './types';

/**
 * Shared microphone button placeholder for Member 3's Telugu Voice Assistant.
 * Member 3 can wrap or extend this component to trigger BHASHINI STT/TTS.
 */
export const VoiceButton: React.FC<VoiceButtonProps> = ({
  onPress,
  isListening = false,
  label = 'Speak in Telugu',
  teluguLabel = 'తెలుగులో మాట్లాడండి',
  disabled = false,
}) => {
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={`${label} (${teluguLabel})`}
      style={[
        styles.container,
        isListening ? styles.listening : null,
        disabled ? styles.disabled : null,
      ]}
    >
      <View style={styles.micBadge}>
        <Ionicons
          name={isListening ? 'radio' : 'mic'}
          size={30}
          color={COLORS.textOnPrimary}
        />
      </View>
      <View style={styles.textBlock}>
        <Text style={styles.title}>{label}</Text>
        <Text style={styles.subtitle}>{teluguLabel}</Text>
      </View>
      <Ionicons
        name="chevron-forward"
        size={24}
        color={COLORS.textOnPrimary}
      />
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.secondary,
    borderRadius: RADII.lg,
    padding: SPACING.md,
    minHeight: 72,
    borderWidth: 2,
    borderColor: COLORS.secondaryDark,
  },
  listening: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primaryDark,
  },
  disabled: {
    opacity: 0.6,
  },
  micBadge: {
    width: 52,
    height: 52,
    borderRadius: RADII.full,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  textBlock: {
    flex: 1,
  },
  title: {
    ...TYPOGRAPHY.subheading,
    color: COLORS.textOnPrimary,
  },
  subtitle: {
    ...TYPOGRAPHY.caption,
    color: COLORS.secondaryLight,
  },
});
