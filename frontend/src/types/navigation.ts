import { NativeStackScreenProps } from '@react-navigation/native-stack';

export type AuthStackParamList = {
  Welcome: undefined;
  Login: undefined;
  Register: undefined;
};

export type AppStackParamList = {
  Home: undefined;
  Tutorial: { fromOnboarding?: boolean } | undefined;
  Balance: undefined;
  SendMoney:
    | {
        recipientEmail?: string;
        recipientPhone?: string;
        recipientUpiId?: string;
        recipientName?: string;
        presetAmount?: string;
        note?: string;
      }
    | undefined;
  TransactionHistory: undefined;
  ScanQR: undefined;
  BusinessSummary: { autoSpeak?: boolean; period?: 'today' | 'all_time' } | undefined;
  ManageAccounts: undefined;
  Help: { initialQuestion?: string } | undefined;
  Profile: undefined;
  Settings: undefined;
  VoiceAssistant: undefined;
};

export type AuthScreenProps<T extends keyof AuthStackParamList> =
  NativeStackScreenProps<AuthStackParamList, T>;

export type AppScreenProps<T extends keyof AppStackParamList> =
  NativeStackScreenProps<AppStackParamList, T>;
