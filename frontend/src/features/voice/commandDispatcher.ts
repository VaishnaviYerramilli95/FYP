import { TRANSLATIONS } from '../../i18n/translations';
import {
  formatPhoneNumberForSpeech,
  formatUpiHandleForSpeech,
} from '../../utils/speechText';
import { formatAmountForSpeech } from '../../utils/validation';
import { AppLanguage } from '../../types';
import { VoiceCommandMatch, VoiceNavigationCallbacks } from './types';

export interface VoiceDispatchOptions {
  language: AppLanguage;
  callbacks: VoiceNavigationCallbacks;
  speak: (text: string) => Promise<void> | void;
  onStatus?: (message: string) => void;
  onError?: (message: string) => void;
}

export interface VoiceDispatchOutcome {
  handled: boolean;
  navigatedTo?: string;
  requestedClarification: boolean;
  autoSubmittedTransfer: false;
}

export async function dispatchVoiceCommand(
  match: VoiceCommandMatch,
  options: VoiceDispatchOptions
): Promise<VoiceDispatchOutcome> {
  const { language, callbacks, speak, onStatus, onError } = options;
  const t = TRANSLATIONS[language];

  if (match.intent === 'UNKNOWN') {
    onError?.(t.voice.unknownCommandPrompt);
    await speak(t.voice.unknownCommandPrompt);
    return {
      handled: false,
      requestedClarification: true,
      autoSubmittedTransfer: false,
    };
  }

  onStatus?.(`${t.voice.heardPrefix}: "${match.transcript}" → ${match.intent}`);

  switch (match.intent) {
    case 'CHECK_BALANCE':
      void speak(`${t.voice.openingPrefix} ${t.navigation.balance}`);
      callbacks.onOpenBalance();
      return {
        handled: true,
        navigatedTo: 'Balance',
        requestedClarification: false,
        autoSubmittedTransfer: false,
      };

    case 'SEND_MONEY': {
      const hasRecipientId = Boolean(match.extractedPhone || match.extractedUpiId);
      const recipientParts: string[] = [];
      if (match.extractedRecipientName) {
        recipientParts.push(match.extractedRecipientName);
      }
      if (match.extractedPhone) {
        recipientParts.push(
          formatPhoneNumberForSpeech(match.extractedPhone, language).replace(/\.$/, '')
        );
      } else if (match.extractedUpiId) {
        recipientParts.push(formatUpiHandleForSpeech(match.extractedUpiId, language));
      }
      const recipientSpeech = recipientParts.join(', ');

      if (recipientSpeech && match.extractedAmount) {
        const amtSpeech = formatAmountForSpeech(match.extractedAmount, language);
        void speak(
          `${recipientSpeech}, ${amtSpeech}. ${
            hasRecipientId
              ? t.voice.sendMoneyVoiceConfirmAsk
              : t.voice.sendMoneyMissingRecipient
          }`
        );
      } else if (recipientSpeech && !match.extractedAmount) {
        void speak(
          `${recipientSpeech}. ${t.voice.sendMoneyMissingAmount}`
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
      return {
        handled: true,
        navigatedTo: 'SendMoney',
        requestedClarification: !hasRecipientId || !match.extractedAmount,
        autoSubmittedTransfer: false,
      };
    }

    case 'TRANSACTION_HISTORY':
      void speak(`${t.voice.openingPrefix} ${t.navigation.history}`);
      callbacks.onOpenTransactionHistory();
      return {
        handled: true,
        navigatedTo: 'TransactionHistory',
        requestedClarification: false,
        autoSubmittedTransfer: false,
      };

    case 'OPEN_PROFILE':
      void speak(`${t.voice.openingPrefix} ${t.navigation.profile}`);
      callbacks.onOpenProfile();
      return {
        handled: true,
        navigatedTo: 'Profile',
        requestedClarification: false,
        autoSubmittedTransfer: false,
      };

    case 'SCAN_QR':
      void speak(`${t.voice.openingPrefix} ${t.navigation.scanQr}`);
      callbacks.onOpenScanQR();
      return {
        handled: true,
        navigatedTo: 'ScanQR',
        requestedClarification: false,
        autoSubmittedTransfer: false,
      };

    case 'BUSINESS_SUMMARY':
      callbacks.onOpenBusinessSummary({
        autoSpeak: Boolean(match.isTodayQuery),
        period: 'today',
        metricFocus: match.businessMetricFocus,
      });
      return {
        handled: true,
        navigatedTo: 'BusinessSummary',
        requestedClarification: false,
        autoSubmittedTransfer: false,
      };

    case 'MANAGE_ACCOUNTS':
      void speak(`${t.voice.openingPrefix} ${t.navigation.manageAccounts}`);
      callbacks.onOpenManageAccounts();
      return {
        handled: true,
        navigatedTo: 'ManageAccounts',
        requestedClarification: false,
        autoSubmittedTransfer: false,
      };

    case 'OPEN_TUTORIAL':
      void speak(`${t.voice.openingPrefix} ${t.navigation.tutorial}`);
      callbacks.onOpenTutorial();
      return {
        handled: true,
        navigatedTo: 'Tutorial',
        requestedClarification: false,
        autoSubmittedTransfer: false,
      };

    case 'CHANGE_LANGUAGE':
      await callbacks.onChangeLanguage(
        match.targetLanguage || (language === 'en' ? 'te' : 'en')
      );
      return {
        handled: true,
        navigatedTo: 'LanguageChange',
        requestedClarification: false,
        autoSubmittedTransfer: false,
      };

    case 'SELECT_ACCOUNT':
      await callbacks.onSelectAccount({
        accountType: match.targetAccountType,
        accountName: match.targetAccountName,
      });
      return {
        handled: true,
        navigatedTo: 'SelectAccount',
        requestedClarification: false,
        autoSubmittedTransfer: false,
      };

    case 'HELP':
      void speak(`${t.voice.openingPrefix} ${t.navigation.help}`);
      callbacks.onShowHelp();
      return {
        handled: true,
        navigatedTo: 'Help',
        requestedClarification: false,
        autoSubmittedTransfer: false,
      };

    case 'OPEN_HOME':
      void speak(`${t.voice.openingPrefix} ${t.navigation.home}`);
      callbacks.onOpenHome?.();
      return {
        handled: true,
        navigatedTo: 'Home',
        requestedClarification: false,
        autoSubmittedTransfer: false,
      };
  }
}
