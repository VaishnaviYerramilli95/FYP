import { AccountType, AppLanguage, AppStackParamList } from '../../types';

/**
 * Rule-based command intents implemented by Member 3 (Telugu Voice Assistant).
 */
export type VoiceCommandIntent =
  | 'CHECK_BALANCE'
  | 'SEND_MONEY'
  | 'TRANSACTION_HISTORY'
  | 'OPEN_PROFILE'
  | 'SCAN_QR'
  | 'BUSINESS_SUMMARY'
  | 'MANAGE_ACCOUNTS'
  | 'HELP'
  | 'OPEN_TUTORIAL'
  | 'CHANGE_LANGUAGE'
  | 'SELECT_ACCOUNT'
  | 'OPEN_HOME'
  | 'UNKNOWN';

export type VoiceRecognitionPhase =
  | 'idle'
  | 'listening'
  | 'processing'
  | 'error';

export interface VoiceCommandMatch {
  intent: VoiceCommandIntent;
  transcript: string;
  confidence: number;
  extractedAmount?: string;
  extractedRecipient?: string;
  extractedRecipientName?: string;
  extractedPhone?: string;
  extractedUpiId?: string;
  extractedNote?: string;
  targetLanguage?: AppLanguage;
  targetAccountType?: AccountType;
  targetAccountName?: string;
  isTodayQuery?: boolean;
  businessMetricFocus?: 'all' | 'income' | 'expenses' | 'net_balance' | 'count';
}

/**
 * Explicit navigation callbacks connecting Member 3's voice engine
 * to the single shared React Navigation stack.
 */
export interface VoiceNavigationCallbacks {
  onOpenBalance: () => void;
  onOpenSendMoney: (params?: AppStackParamList['SendMoney']) => void;
  onOpenTransactionHistory: () => void;
  onOpenProfile: () => void;
  onOpenScanQR: () => void;
  onOpenBusinessSummary: (params?: AppStackParamList['BusinessSummary']) => void;
  onOpenManageAccounts: () => void;
  onOpenTutorial: () => void;
  onChangeLanguage: (language: AppLanguage) => Promise<void> | void;
  onSelectAccount: (criteria: {
    accountType?: AccountType;
    accountName?: string;
  }) => Promise<boolean> | boolean;
  onShowHelp: (initialQuestion?: string) => void;
  onOpenHome?: () => void;
}

export interface VoiceAssistantCallbacks extends VoiceNavigationCallbacks {
  onNavigate: (
    route: keyof AppStackParamList,
    params?: AppStackParamList[keyof AppStackParamList]
  ) => void;
  onCommandMatched?: (match: VoiceCommandMatch) => void;
}

export interface VoiceButtonProps {
  onPress: () => void;
  isListening?: boolean;
  isProcessing?: boolean;
  label?: string;
  teluguLabel?: string;
  disabled?: boolean;
}
