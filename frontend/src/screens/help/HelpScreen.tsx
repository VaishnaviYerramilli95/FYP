import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  ErrorMessage,
  InputField,
  LoadingIndicator,
  PrimaryButton,
  ScreenContainer,
  VoiceActionButton,
} from '../../components';
import { useLanguage } from '../../context/LanguageContext';
import { AppScreenProps, HelpChatMessage } from '../../types';
import { COLORS, RADII, SPACING, TYPOGRAPHY } from '../../utils/theme';

export const HelpScreen: React.FC<AppScreenProps<'Help'>> = ({
  navigation,
}) => {
  const { t, speak } = useLanguage();

  const [messages, setMessages] = useState<HelpChatMessage[]>([
    {
      id: 'welcome_msg',
      sender: 'assistant',
      text: t.help.welcomeMessage,
      timestamp: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
    },
  ]);
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const matchTopicAnswer = (query: string): string => {
    const lower = query.toLowerCase();
    const topics = t.help.quickTopics;

    if (lower.includes('qr') || lower.includes('scan') || lower.includes('స్కాన్')) {
      return topics[0].answer;
    }
    if (
      lower.includes('send') ||
      lower.includes('money') ||
      lower.includes('pay') ||
      lower.includes('డబ్బు')
    ) {
      return topics[1].answer;
    }
    if (
      lower.includes('balance') ||
      lower.includes('hidden') ||
      lower.includes('బ్యాలెన్స్')
    ) {
      return topics[2].answer;
    }
    if (
      lower.includes('account') ||
      lower.includes('business') ||
      lower.includes('ఖాతా') ||
      lower.includes('వ్యాపార')
    ) {
      return topics[3].answer;
    }

    return `${t.help.welcomeMessage} ${topics[0].answer}`;
  };

  const askQuestion = async (rawText: string, presetAnswer?: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || loading) {
      return;
    }

    setNotice(null);
    setLoading(true);

    const nowTime = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });

    const userMsg: HelpChatMessage = {
      id: `u_${Date.now()}`,
      sender: 'user',
      text: trimmed,
      timestamp: nowTime,
    };

    const replyText = presetAnswer || matchTopicAnswer(trimmed);
    const botMsg: HelpChatMessage = {
      id: `a_${Date.now() + 1}`,
      sender: 'assistant',
      text: replyText,
      timestamp: nowTime,
    };

    setMessages((prev) => [...prev, userMsg, botMsg]);
    setQuestion('');
    setLoading(false);
    void speak(replyText);
  };

  const lastAssistantMessage =
    [...messages].reverse().find((m) => m.sender === 'assistant')?.text ||
    t.help.welcomeMessage;

  return (
    <ScreenContainer>
      <Text style={styles.title}>{t.help.screenTitle}</Text>

      <View style={styles.voiceRow}>
        <VoiceActionButton
          mode="speak"
          label={t.help.speakLastAnswer}
          textToSpeak={lastAssistantMessage}
          style={styles.voiceFlex}
        />
        <VoiceActionButton
          mode="listen"
          label={t.help.micInputButton}
          onPress={() => {
            setNotice(t.help.micPendingNotice);
            void speak(t.help.micPendingNotice);
          }}
          style={styles.voiceFlex}
        />
      </View>

      <ErrorMessage message={notice} variant="warning" />

      <View style={styles.chatBox}>
        {messages.map((msg) => (
          <View
            key={msg.id}
            style={[
              styles.bubble,
              msg.sender === 'user' ? styles.userBubble : styles.botBubble,
            ]}
          >
            <View style={styles.bubbleHeader}>
              <Ionicons
                name={
                  msg.sender === 'user'
                    ? 'person-outline'
                    : 'chatbubble-ellipses-outline'
                }
                size={16}
                color={
                  msg.sender === 'user'
                    ? COLORS.textOnPrimary
                    : COLORS.primaryDark
                }
              />
              <Text
                style={[
                  styles.bubbleTime,
                  msg.sender === 'user' ? styles.userText : styles.botText,
                ]}
              >
                {msg.timestamp}
              </Text>
            </View>
            <Text
              style={[
                styles.bubbleText,
                msg.sender === 'user' ? styles.userText : styles.botText,
              ]}
            >
              {msg.text}
            </Text>
          </View>
        ))}

        {loading ? <LoadingIndicator message={t.common.loading} /> : null}
      </View>

      <Text style={styles.topicsTitle}>{t.help.quickPromptsTitle}</Text>
      <View style={styles.topicsList}>
        {t.help.quickTopics.map((topic) => (
          <TouchableOpacity
            key={topic.id}
            onPress={() => void askQuestion(topic.question, topic.answer)}
            accessibilityRole="button"
            style={styles.topicChip}
          >
            <Text style={styles.topicChipText}>{topic.question}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <InputField
        label={t.help.screenTitle}
        placeholder={t.help.inputPlaceholder}
        value={question}
        onChangeText={setQuestion}
        leftIcon="help-circle-outline"
        onVoiceInputPress={() => {
          setNotice(t.help.micPendingNotice);
          void speak(t.help.micPendingNotice);
        }}
      />

      <PrimaryButton
        title={t.help.sendQuestionButton}
        iconName="send-outline"
        onPress={() => void askQuestion(question)}
        variant="secondary"
        style={styles.buttonGap}
      />

      <PrimaryButton
        title={t.help.openTutorialButton}
        iconName="school-outline"
        onPress={() => navigation.navigate('Tutorial')}
        variant="primary"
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
  title: {
    ...TYPOGRAPHY.heading,
    marginBottom: SPACING.sm,
  },
  voiceRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  voiceFlex: {
    flex: 1,
  },
  chatBox: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
    gap: SPACING.sm,
  },
  bubble: {
    borderRadius: RADII.md,
    padding: SPACING.md,
    maxWidth: '92%',
  },
  userBubble: {
    alignSelf: 'flex-end',
    backgroundColor: COLORS.primary,
  },
  botBubble: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.primaryLight,
  },
  bubbleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  bubbleTime: {
    fontSize: 12,
    opacity: 0.85,
  },
  bubbleText: {
    ...TYPOGRAPHY.body,
  },
  userText: {
    color: COLORS.textOnPrimary,
  },
  botText: {
    color: COLORS.primaryDark,
  },
  topicsTitle: {
    ...TYPOGRAPHY.subheading,
    fontSize: 16,
    marginBottom: SPACING.xs,
  },
  topicsList: {
    gap: SPACING.xs,
    marginBottom: SPACING.md,
  },
  topicChip: {
    backgroundColor: COLORS.secondaryLight,
    borderWidth: 1,
    borderColor: COLORS.secondary,
    borderRadius: RADII.md,
    padding: SPACING.sm,
    minHeight: 48,
    justifyContent: 'center',
  },
  topicChipText: {
    ...TYPOGRAPHY.body,
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.secondaryDark,
  },
  buttonGap: {
    marginBottom: SPACING.sm,
  },
});
