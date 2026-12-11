import React, { useCallback, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  ErrorMessage,
  InputField,
  PrimaryButton,
  ScreenContainer,
  VoiceActionButton,
} from '../../components';
import { useBankAccounts } from '../../context/BankAccountContext';
import { useLanguage } from '../../context/LanguageContext';
import { TRANSLATIONS } from '../../i18n/translations';
import { formatAmountForSpeech } from '../../services/speech';
import { AccountType, AppLanguage, AppScreenProps } from '../../types';
import { COLORS, RADII, SPACING, TYPOGRAPHY } from '../../utils/theme';
import { matchVoiceIntent } from './intentMatcher';
import {
  VoiceCommandIntent,
  VoiceCommandMatch,
  VoiceNavigationCallbacks,
} from './types';

interface PlannedVoiceAction {
  intent: Exclude<VoiceCommandIntent, 'UNKNOWN'>;
  label: string;
  teluguExample: string;
  englishExample: string;
  onPress: () => void;
}

export const VoiceAssistantScreen: React.FC<
  AppScreenProps<'VoiceAssistant'>
> = ({ navigation }) => {
  const { language, setLanguage, toggleLanguage, t, speak } = useLanguage();
  const { accounts, activeAccount, selectActiveAccount } = useBankAccounts();
  const [showHelp, setShowHelp] = useState(false);
  const [phraseInput, setPhraseInput] = useState('');
  const [lastMatch, setLastMatch] = useState<VoiceCommandMatch | null>(null);
  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);
  const [errorFeedback, setErrorFeedback] = useState<string | null>(null);

  const handleSelectAccount = useCallback(
    async (criteria: { accountType?: AccountType; accountName?: string }) => {
      const matchAcc = accounts.find((acc) => {
        if (criteria.accountType && acc.accountType === criteria.accountType) {
          return true;
        }
        if (
          criteria.accountName &&
          acc.displayName.toLowerCase().includes(criteria.accountName.toLowerCase())
        ) {
          return true;
        }
        return false;
      });
      if (matchAcc) {
        await selectActiveAccount(matchAcc.id);
        void speak(`${t.voice.accountSwitchedSpeech} ${matchAcc.displayName}`);
        setStatusFeedback(
          `${t.voice.accountSwitchedSpeech} ${matchAcc.displayName}`
        );
        return true;
      }
      void speak(t.voice.accountNotFoundSpeech);
      navigation.navigate('ManageAccounts');
      return false;
    },
    [accounts, navigation, selectActiveAccount, speak, t]
  );

  const handleChangeLanguage = useCallback(
    async (targetLang?: AppLanguage) => {
      const nextLang: AppLanguage =
        targetLang || (language === 'en' ? 'te' : 'en');
      await setLanguage(nextLang);
      const confirmation = TRANSLATIONS[nextLang].voice.languageChangedSpeech;
      setStatusFeedback(confirmation);
      // Speak directly after updating language context using next dictionary.
      void speak(confirmation);
    },
    [language, setLanguage, speak]
  );

  const callbacks: VoiceNavigationCallbacks = useMemo(
    () => ({
      onOpenBalance: () => navigation.navigate('Balance'),
      onOpenSendMoney: (params) => navigation.navigate('SendMoney', params),
      onOpenTransactionHistory: () => navigation.navigate('TransactionHistory'),
      onOpenProfile: () => navigation.navigate('Profile'),
      onOpenScanQR: () => navigation.navigate('ScanQR'),
      onOpenBusinessSummary: (params) => {
        if (activeAccount?.accountType !== 'business') {
          void speak(t.voice.businessAccountRequiredSpeech);
          setErrorFeedback(t.voice.businessAccountRequiredSpeech);
          navigation.navigate('ManageAccounts');
          return;
        }
        navigation.navigate('BusinessSummary', params);
      },
      onOpenManageAccounts: () => navigation.navigate('ManageAccounts'),
      onOpenTutorial: () => navigation.navigate('Tutorial'),
      onChangeLanguage: (lang) => handleChangeLanguage(lang),
      onSelectAccount: (criteria) => handleSelectAccount(criteria),
      onShowHelp: (initialQuestion) => {
        setShowHelp(true);
        if (initialQuestion) {
          navigation.navigate('Help', { initialQuestion });
        } else {
          navigation.navigate('Help');
        }
      },
    }),
    [
      activeAccount?.accountType,
      handleChangeLanguage,
      handleSelectAccount,
      navigation,
      speak,
      t.voice.businessAccountRequiredSpeech,
    ]
  );

  const dispatchMatchedCommand = useCallback(
    async (match: VoiceCommandMatch) => {
      setLastMatch(match);
      setErrorFeedback(null);
      setStatusFeedback(null);

      if (match.intent === 'UNKNOWN') {
        setErrorFeedback(t.voice.unknownCommandPrompt);
        void speak(t.voice.unknownCommandPrompt);
        return;
      }

      setStatusFeedback(`${t.voice.heardPrefix}: "${match.transcript}" → ${match.intent}`);

      switch (match.intent) {
        case 'CHECK_BALANCE':
          void speak(`${t.voice.openingPrefix} ${t.navigation.balance}`);
          callbacks.onOpenBalance();
          break;
        case 'SEND_MONEY': {
          const hasRecipientId = Boolean(
            match.extractedPhone || match.extractedUpiId
          );
          if (match.extractedRecipientName && match.extractedAmount) {
            const amtSpeech = formatAmountForSpeech(
              match.extractedAmount,
              language
            );
            void speak(
              `${match.extractedRecipientName}, ${amtSpeech}. ${
                hasRecipientId
                  ? t.voice.sendMoneyVoiceConfirmAsk
                  : t.voice.sendMoneyMissingRecipient
              }`
            );
          } else if (match.extractedRecipientName && !match.extractedAmount) {
            void speak(
              `${match.extractedRecipientName}. ${t.voice.sendMoneyMissingAmount}`
            );
          } else if (!hasRecipientId) {
            void speak(`${t.voice.openingPrefix} ${t.navigation.sendMoney}`);
          }
          callbacks.onOpenSendMoney({
            recipientName: match.extractedRecipientName,
            recipientPhone: match.extractedPhone,
            recipientUpiId: match.extractedUpiId,
            presetAmount: match.extractedAmount,
          });
          break;
        }
        case 'TRANSACTION_HISTORY':
          void speak(`${t.voice.openingPrefix} ${t.navigation.history}`);
          callbacks.onOpenTransactionHistory();
          break;
        case 'OPEN_PROFILE':
          void speak(`${t.voice.openingPrefix} ${t.navigation.profile}`);
          callbacks.onOpenProfile();
          break;
        case 'SCAN_QR':
          void speak(`${t.voice.openingPrefix} ${t.navigation.scanQr}`);
          callbacks.onOpenScanQR();
          break;
        case 'BUSINESS_SUMMARY':
          callbacks.onOpenBusinessSummary({
            autoSpeak: Boolean(match.isTodayQuery),
            period: 'today',
          });
          break;
        case 'MANAGE_ACCOUNTS':
          void speak(`${t.voice.openingPrefix} ${t.navigation.manageAccounts}`);
          callbacks.onOpenManageAccounts();
          break;
        case 'OPEN_TUTORIAL':
          void speak(`${t.voice.openingPrefix} ${t.navigation.tutorial}`);
          callbacks.onOpenTutorial();
          break;
        case 'CHANGE_LANGUAGE':
          await callbacks.onChangeLanguage(
            match.targetLanguage || (language === 'en' ? 'te' : 'en')
          );
          break;
        case 'SELECT_ACCOUNT':
          await callbacks.onSelectAccount({
            accountType: match.targetAccountType,
            accountName: match.targetAccountName,
          });
          break;
        case 'HELP':
          void speak(`${t.voice.openingPrefix} ${t.navigation.help}`);
          callbacks.onShowHelp();
          break;
      }
    },
    [
      callbacks,
      language,
      speak,
      t.navigation,
      t.voice.heardPrefix,
      t.voice.openingPrefix,
      t.voice.sendMoneyMissingAmount,
      t.voice.sendMoneyMissingRecipient,
      t.voice.sendMoneyVoiceConfirmAsk,
      t.voice.unknownCommandPrompt,
    ]
  );

  const plannedCommands: PlannedVoiceAction[] = [
    {
      intent: 'CHECK_BALANCE',
      label: t.navigation.balance,
      teluguExample: 'నా బ్యాలెన్స్ ఎంత?',
      englishExample: 'Check balance',
      onPress: callbacks.onOpenBalance,
    },
    {
      intent: 'SEND_MONEY',
      label: t.navigation.sendMoney,
      teluguExample: 'డబ్బులు పంపాలి',
      englishExample: 'Send money',
      onPress: () => callbacks.onOpenSendMoney(),
    },
    {
      intent: 'TRANSACTION_HISTORY',
      label: t.navigation.history,
      teluguExample: 'నా లావాదేవీలు చూపించు',
      englishExample: 'Show transaction history',
      onPress: callbacks.onOpenTransactionHistory,
    },
    {
      intent: 'SCAN_QR',
      label: t.navigation.scanQr,
      teluguExample: 'క్యూఆర్ స్కాన్ చేయి',
      englishExample: 'Scan QR',
      onPress: callbacks.onOpenScanQR,
    },
    {
      intent: 'MANAGE_ACCOUNTS',
      label: t.navigation.manageAccounts,
      teluguExample: 'నా ఖాతాలు చూపించు',
      englishExample: 'Manage accounts',
      onPress: callbacks.onOpenManageAccounts,
    },
    {
      intent: 'SELECT_ACCOUNT',
      label: t.voice.selectAccountLabel,
      teluguExample: 'వ్యాపార ఖాతా ఎంచుకో',
      englishExample: 'Select business account',
      onPress: () => void callbacks.onSelectAccount({ accountType: 'business' }),
    },
    {
      intent: 'BUSINESS_SUMMARY',
      label: t.navigation.businessSummary,
      teluguExample: 'ఈరోజు వ్యాపార సారాంశం',
      englishExample: "Today's business summary",
      onPress: () =>
        callbacks.onOpenBusinessSummary({ autoSpeak: true, period: 'today' }),
    },
    {
      intent: 'OPEN_PROFILE',
      label: t.navigation.profile,
      teluguExample: 'నా ప్రొఫైల్ చూపించు',
      englishExample: 'Open profile',
      onPress: callbacks.onOpenProfile,
    },
    {
      intent: 'OPEN_TUTORIAL',
      label: t.navigation.tutorial,
      teluguExample: 'ట్యుటోరియల్ చూపించు',
      englishExample: 'Open tutorial',
      onPress: callbacks.onOpenTutorial,
    },
    {
      intent: 'CHANGE_LANGUAGE',
      label: t.voice.changeLanguageLabel,
      teluguExample: 'తెలుగు భాషలో మార్చు',
      englishExample: 'Switch to English',
      onPress: () => void toggleLanguage(),
    },
    {
      intent: 'HELP',
      label: t.navigation.help,
      teluguExample: 'నాకు సహాయం కావాలి',
      englishExample: 'I need help',
      onPress: () => callbacks.onShowHelp(),
    },
  ];

  return (
    <ScreenContainer>
      <View style={styles.heroCard}>
        <View style={styles.micCircle}>
          <Ionicons name="mic" size={44} color={COLORS.textOnPrimary} />
        </View>
        <Text style={styles.title}>{t.voice.screenTitle}</Text>
        <Text style={styles.subtitle}>{t.voice.subtitle}</Text>

        <VoiceActionButton
          mode="listen"
          label={t.voice.tapToSpeakCommand}
          speakReadback={false}
          onIntentMatched={(match) => void dispatchMatchedCommand(match)}
          onRecognitionError={(msg) => setErrorFeedback(msg)}
          style={styles.voiceBtn}
        />

        <VoiceActionButton
          mode="speak"
          label={t.voice.speakCommandsButton}
          textToSpeak={t.home.homeVoiceSummary}
          style={styles.voiceBtn}
        />
      </View>

      <ErrorMessage message={errorFeedback} variant="error" />
      <ErrorMessage message={statusFeedback} variant="success" />

      {lastMatch ? (
        <View style={styles.matchCard}>
          <Text style={styles.matchLabel}>
            {t.voice.heardPrefix}: {lastMatch.transcript}
          </Text>
          <Text style={styles.matchIntent}>
            {lastMatch.intent} ({Math.round(lastMatch.confidence * 100)}%)
          </Text>
        </View>
      ) : null}

      <View style={styles.sectionCard}>
        <InputField
          label={t.voice.testCommandLabel}
          placeholder={t.voice.testCommandPlaceholder}
          value={phraseInput}
          onChangeText={setPhraseInput}
          leftIcon="mic-outline"
        />
        <PrimaryButton
          title={t.voice.runCommandButton}
          iconName="play-outline"
          onPress={() => {
            const matched = matchVoiceIntent(phraseInput);
            void dispatchMatchedCommand(matched);
          }}
          variant="primary"
        />
      </View>

      {showHelp ? (
        <View style={styles.helpCard}>
          <Text style={styles.helpTitle}>{t.voice.helpTitle}</Text>
          <Text style={styles.helpBody}>{t.voice.helpBody}</Text>
        </View>
      ) : null}

      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>{t.voice.targetsTitle}</Text>
        <Text style={styles.sectionHint}>{t.voice.targetsHint}</Text>

        {plannedCommands.map((cmd) => (
          <View key={cmd.intent} style={styles.commandRow}>
            <View style={styles.commandText}>
              <Text style={styles.commandIntent}>{cmd.intent}</Text>
              <Text style={styles.commandTelugu}>
                {language === 'te' ? cmd.teluguExample : cmd.englishExample}
              </Text>
            </View>
            <PrimaryButton
              title={cmd.label}
              onPress={cmd.onPress}
              variant="outline"
              style={styles.targetBtn}
            />
          </View>
        ))}
      </View>

      <PrimaryButton
        title={t.common.backToHome}
        iconName="home-outline"
        onPress={() => navigation.navigate('Home')}
        variant="primary"
      />
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  heroCard: {
    backgroundColor: COLORS.primaryLight,
    borderRadius: RADII.lg,
    padding: SPACING.lg,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.primary,
    marginBottom: SPACING.md,
  },
  micCircle: {
    width: 84,
    height: 84,
    borderRadius: RADII.full,
    backgroundColor: COLORS.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  title: {
    ...TYPOGRAPHY.heading,
    color: COLORS.primaryDark,
    textAlign: 'center',
  },
  subtitle: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: SPACING.xs,
    marginBottom: SPACING.md,
  },
  voiceBtn: {
    width: '100%',
    marginBottom: SPACING.sm,
  },
  matchCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.primary,
    marginBottom: SPACING.md,
  },
  matchLabel: {
    ...TYPOGRAPHY.body,
    fontWeight: '600',
  },
  matchIntent: {
    ...TYPOGRAPHY.caption,
    color: COLORS.primaryDark,
    marginTop: 2,
  },
  helpCard: {
    backgroundColor: COLORS.secondaryLight,
    borderRadius: RADII.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.secondary,
    marginBottom: SPACING.md,
  },
  helpTitle: {
    ...TYPOGRAPHY.subheading,
    color: COLORS.secondaryDark,
    marginBottom: SPACING.xs,
  },
  helpBody: {
    ...TYPOGRAPHY.body,
    color: COLORS.secondaryDark,
  },
  sectionCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  sectionTitle: {
    ...TYPOGRAPHY.subheading,
    marginBottom: SPACING.xs,
  },
  sectionHint: {
    ...TYPOGRAPHY.caption,
    marginBottom: SPACING.md,
  },
  commandRow: {
    paddingVertical: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  commandText: {
    marginBottom: SPACING.xs,
  },
  commandIntent: {
    ...TYPOGRAPHY.caption,
    fontWeight: '700',
    color: COLORS.primary,
  },
  commandTelugu: {
    ...TYPOGRAPHY.body,
    color: COLORS.textPrimary,
  },
  targetBtn: {
    minHeight: 52,
    paddingVertical: SPACING.xs,
  },
});
