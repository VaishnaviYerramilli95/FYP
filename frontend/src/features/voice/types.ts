import { AppStackParamList } from '../../types';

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
  | 'HELP'
  | 'UNKNOWN';

export interface VoiceCommandMatch {
  intent: VoiceCommandIntent;
  transcript: string;
  confidence: number;
  extractedAmount?: string;
  extractedRecipient?: string;
}

export interface VoiceAssistantCallbacks {
  onNavigate: (
    route: keyof AppStackParamList,
    params?: AppStackParamList[keyof AppStackParamList]
  ) => void;
  onCommandMatched?: (match: VoiceCommandMatch) => void;
}

export interface VoiceButtonProps {
  onPress: () => void;
  isListening?: boolean;
  label?: string;
  teluguLabel?: string;
  disabled?: boolean;
}
