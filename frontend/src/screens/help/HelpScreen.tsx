import React, { useEffect, useState } from 'react';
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
  route,
}) => {
  const { language, t, speak } = useLanguage();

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

  useEffect(() => {
    setMessages((prev) =>
      prev.map((msg) =>
        msg.id === 'welcome_msg'
          ? { ...msg, text: t.help.welcomeMessage }
          : msg
      )
    );
  }, [language, t.help.welcomeMessage]);

  useEffect(() => {
    const incoming = route.params?.initialQuestion?.trim();
    if (incoming) {
      void askQuestion(incoming);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route.params?.initialQuestion]);

  const matchTopic = (
    query: string
  ): {
    answer: string;
    route?: HelpChatMessage['actionRoute'];
    actionLabel?: string;
  } => {
    const lower = query.toLowerCase();
    const topics = t.help.quickTopics;

    if (lower.includes('qr') || lower.includes('scan') || lower.includes('స్కాన్') || lower.includes('క్యూఆర్')) {
      return topics[0];
    }
    if (
      lower.includes('send') ||
      lower.includes('money') ||
      lower.includes('pay') ||
      lower.includes('డబ్బు') ||
      lower.includes('పంప')
    ) {
      return topics[1];
    }
    if (
      lower.includes('balance') ||
      lower.includes('hidden') ||
      lower.includes('బ్యాలెన్స్')
    ) {
      return topics[2];
    }
    if (
      lower.includes('business') ||
      lower.includes('వ్యాపార') ||
      lower.includes('ఆదాయం')
    ) {
      return topics[5] || topics[3];
    }
    if (
      lower.includes('voice') ||
      lower.includes('mic') ||
      lower.includes('వాయిస్') ||
      lower.includes('మాట్లాడ')
    ) {
      return topics[6] || topics[0];
    }
    if (
      lower.includes('account') ||
      lower.includes('switch') ||
      lower.includes('ఖాతా') ||
      lower.includes('అకౌంట్')
    ) {
      return topics[3];
    }
    if (
      lower.includes('history') ||
      lower.includes('transaction') ||
      lower.includes('లావాదేవీ') ||
      lower.includes('ట్రాన్సాక్షన్')
    ) {
      return topics[4] || {
        answer: t.history.tapToInspectHint,
        route: 'TransactionHistory',
        actionLabel: `${t.help.openModulePrefix} ${t.navigation.history}`,
      };
    }
    if (
      lower.includes('tutorial') ||
      lower.includes('guide') ||
      lower.includes('మార్గదర్శి') ||
      lower.includes('ట్యుటోరియల్')
    ) {
      return {
        answer: t.help.openTutorialButton,
        route: 'Tutorial',
        actionLabel: t.help.openTutorialButton,
      };
    }

    return {
      answer: `${t.help.welcomeMessage} ${topics[0].answer}`,
      route: topics[0].route,
      actionLabel: topics[0].actionLabel,
    };
  };

  const askQuestion = async (
    rawText: string,
    presetTopic?: {
      answer: string;
      route?: HelpChatMessage['actionRoute'];
      actionLabel?: string;
    }
  ) => {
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

    const matched = presetTopic || matchTopic(trimmed);
    const botMsg: HelpChatMessage = {
      id: `a_${Date.now() + 1}`,
      sender: 'assistant',
      text: matched.answer,
      timestamp: nowTime,
      actionRoute: matched.route,
      actionLabel: matched.actionLabel,
    };

    setMessages((prev) => [...prev, userMsg, botMsg]);
    setQuestion('');
    setLoading(false);
    void speak(matched.answer);
  };

  const lastAssistantMessage =
    [...messages].reverse().find((m) => m.sender === 'assistant')?.text ||
    t.help.welcomeMessage;

  return (
    <ScreenContainer>
      <Text style={styles.title}>{t.help.screenTitle}</Text>
      <View style={styles.disclosurePill}>
        <Ionicons
          name="information-circle-outline"
          size={16}
          color={COLORS.primaryDark}
        />
        <Text style={styles.disclosureText}>{t.help.ruleBasedBadge}</Text>
      </View>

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
          speakReadback={false}
          onTranscript={(spoken) => void askQuestion(spoken)}
          onRecognitionError={(msg) => setNotice(msg)}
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
            {msg.sender === 'assistant' && msg.actionRoute && msg.actionLabel ? (
              <TouchableOpacity
                onPress={() => navigation.navigate(msg.actionRoute!)}
                accessibilityRole="button"
                style={styles.moduleLinkBtn}
              >
                <Text style={styles.moduleLinkText}>{msg.actionLabel}</Text>
                <Ionicons
                  name="arrow-forward"
                  size={16}
                  color={COLORS.textOnPrimary}
                />
              </TouchableOpacity>
            ) : null}
          </View>
        ))}

        {loading ? <LoadingIndicator message={t.common.loading} /> : null}
      </View>

      <Text style={styles.topicsTitle}>{t.help.quickPromptsTitle}</Text>
      <View style={styles.topicsList}>
        {t.help.quickTopics.map((topic) => (
          <TouchableOpacity
            key={topic.id}
            onPress={() => void askQuestion(topic.question, topic)}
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
        enableVoiceInput
        onVoiceValue={(spoken) => {
          setQuestion(spoken);
          void askQuestion(spoken);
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
    marginBottom: SPACING.xs,
  },
  disclosurePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.primaryLight,
    borderRadius: RADII.md,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    marginBottom: SPACING.md,
  },
  disclosureText: {
    flex: 1,
    ...TYPOGRAPHY.caption,
    color: COLORS.primaryDark,
    fontWeight: '600',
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
  moduleLinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    backgroundColor: COLORS.primary,
    borderRadius: RADII.full,
    paddingHorizontal: SPACING.md,
    paddingVertical: 6,
    marginTop: SPACING.sm,
  },
  moduleLinkText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textOnPrimary,
    fontWeight: '700',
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
