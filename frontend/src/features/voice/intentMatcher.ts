import { AccountType, AppLanguage } from '../../types';
import {
  parseSpokenAmount,
  parseSpokenMobileNumber,
  parseSpokenUpiId,
} from './fieldParsers';
import { VoiceCommandIntent, VoiceCommandMatch } from './types';

interface IntentRule {
  intent: Exclude<VoiceCommandIntent, 'UNKNOWN'>;
  strongPatterns: RegExp[];
  weakPatterns: RegExp[];
}

const INTENT_RULES: IntentRule[] = [
  {
    intent: 'CHANGE_LANGUAGE',
    strongPatterns: [
      /(తెలుగు\s*భాషలో\s*మార్చు|తెలుగులో\s*మార్చు|తెలుగు\s*పెట్టు|ఇంగ్లీష్\s*భాషలో\s*మార్చు|ఇంగ్లీష్లో\s*మార్చు)/i,
      /(switch\s+to\s+(telugu|english)|change\s+language(\s+to\s+(telugu|english))?|use\s+(telugu|english))/i,
    ],
    weakPatterns: [/(భాష\s*మార్చు|language)/i],
  },
  {
    intent: 'SELECT_ACCOUNT',
    strongPatterns: [
      /(వ్యాపార\s*ఖాతా\s*(ఎంచుకో|పెట్టు|మార్చు)|వ్యక్తిగత\s*ఖాతా\s*(ఎంచుకో|పెట్టు|మార్చు)|ఖాతా\s*మార్చు)/i,
      /(select|switch|choose)\s+(my\s+)?(personal|business)\s+account/i,
      /(switch\s+account|select\s+account)/i,
    ],
    weakPatterns: [],
  },
  {
    intent: 'MANAGE_ACCOUNTS',
    strongPatterns: [
      /(నా\s*ఖాతాలు\s*చూపించు|ఖాతాలు\s*చూపించు|ఖాతాల\s*నిర్వహణ|కొత్త\s*ఖాతా\s*జతచేయి)/i,
      /(manage\s+accounts|my\s+accounts|show\s+accounts|add\s+account|bank\s+accounts)/i,
    ],
    weakPatterns: [/(ఖాతాలు|accounts)/i],
  },
  {
    intent: 'BUSINESS_SUMMARY',
    strongPatterns: [
      /(ఈరోజు\s*వ్యాపార\s*సారాంశం|నేటి\s*వ్యాపార\s*సారాంశం|వ్యాపార\s*సారాంశం|వ్యాపార\s*వివరాలు|రోజువారీ\s*వ్యాపారం)/i,
      /(today'?s\s+business\s+summary|daily\s+business\s+summary|business\s+summary|shop\s+summary)/i,
    ],
    weakPatterns: [/(వ్యాపారం|business)/i],
  },
  {
    intent: 'OPEN_TUTORIAL',
    strongPatterns: [
      /(ట్యుటోరియల్\s*చూపించు|మార్గదర్శి\s*చూపించు|మార్గదర్శి\s*తెరువు|ఎలా\s*వాడాలో\s*చూపించు)/i,
      /(open\s+tutorial|show\s+tutorial|start\s+tutorial|open\s+guidance|replay\s+tutorial|guide\s+me)/i,
    ],
    weakPatterns: [/(ట్యుటోరియల్|మార్గదర్శి|tutorial|guidance)/i],
  },
  {
    intent: 'SCAN_QR',
    strongPatterns: [
      /(క్యూఆర్\s*స్కాన్\s*చేయి|క్యూఆర్\s*స్కాన్|QR\s*స్కాన్|స్కాన్\s*చేసి\s*చెల్లించు)/i,
      /(scan\s*qr(\s*code)?|open\s+qr\s*scanner|pay\s+by\s*qr)/i,
    ],
    weakPatterns: [/(క్యూఆర్|qr|స్కాన్|scan)/i],
  },
  {
    intent: 'CHECK_BALANCE',
    strongPatterns: [
      /(నా\s*బ్యాలెన్స్\s*ఎంత|బ్యాలెన్స్\s*చూపించు|బ్యాలెన్స్\s*చెప్పు|బ్యాలెన్స్\s*తెలుసుకోవాలి|డబ్బులు\s*ఎంత\s*ఉన్నాయి)/i,
      /(check\s+(my\s+)?balance|what\s+is\s+(my\s+)?balance|show\s+(my\s+)?balance|balance\s+enquiry)/i,
    ],
    weakPatterns: [/(బ్యాలెన్స్|balance)/i],
  },
  {
    intent: 'TRANSACTION_HISTORY',
    strongPatterns: [
      /(నా\s*లావాదేవీలు\s*చూపించు|లావాదేవీల\s*చరిత్ర|లావాదేవీలు\s*చూపించు|పాత\s*చెల్లింపులు)/i,
      /(show\s+(my\s+)?transaction\s+history|transaction\s+history|recent\s+transactions|payment\s+history|my\s+transactions)/i,
    ],
    weakPatterns: [/(లావాదేవీలు|చరిత్ర|history|transactions)/i],
  },
  {
    intent: 'SEND_MONEY',
    strongPatterns: [
      /(డబ్బులు\s*పంపాలి|డబ్బు\s*పంపించు|డబ్బు\s*పంపండి|డబ్బులు\s*పంపు|చెల్లింపు\s*చేయాలి)/i,
      /(send\s+money|transfer\s+money|pay\s+\d+|pay\s+to\s+)/i,
    ],
    weakPatterns: [/(డబ్బులు\s*పంపు|పంపాలి|send|transfer)/i],
  },
  {
    intent: 'OPEN_PROFILE',
    strongPatterns: [
      /(నా\s*ప్రొఫైల్\s*చూపించు|ప్రొఫైల్\s*చూపించు|ప్రొఫైల్\s*తెరువు)/i,
      /(open\s+(my\s+)?profile|show\s+(my\s+)?profile|my\s+profile)/i,
    ],
    weakPatterns: [/(ప్రొఫైల్|profile)/i],
  },
  {
    intent: 'HELP',
    strongPatterns: [
      /(నాకు\s*సహాయం\s*కావాలి|సహాయం\s*కావాలి|సహాయం\s*చూపించు|సహాయం\s*చేయి)/i,
      /(i\s+need\s+help|open\s+help|help\s+me|help\s+assistant|support)/i,
    ],
    weakPatterns: [/(సహాయం|help)/i],
  },
];

export const CONFIDENCE_THRESHOLD = 0.55;

function detectTargetLanguage(transcript: string): AppLanguage | undefined {
  const lower = transcript.toLowerCase();
  if (lower.includes('తెలుగు') || lower.includes('telugu')) {
    return 'te';
  }
  if (lower.includes('ఇంగ్లీష్') || lower.includes('english')) {
    return 'en';
  }
  return undefined;
}

function detectTargetAccountType(transcript: string): AccountType | undefined {
  const lower = transcript.toLowerCase();
  if (lower.includes('వ్యాపార') || lower.includes('business')) {
    return 'business';
  }
  if (lower.includes('వ్యక్తిగత') || lower.includes('personal')) {
    return 'personal';
  }
  return undefined;
}

export function matchVoiceIntent(rawTranscript: string): VoiceCommandMatch {
  const transcript = rawTranscript.trim();
  if (!transcript) {
    return {
      intent: 'UNKNOWN',
      transcript: '',
      confidence: 0,
    };
  }

  let bestIntent: VoiceCommandIntent = 'UNKNOWN';
  let bestConfidence = 0;

  for (const rule of INTENT_RULES) {
    if (rule.strongPatterns.some((pattern) => pattern.test(transcript))) {
      bestIntent = rule.intent;
      bestConfidence = 0.92;
      break;
    }
    if (
      bestConfidence < 0.65 &&
      rule.weakPatterns.some((pattern) => pattern.test(transcript))
    ) {
      bestIntent = rule.intent;
      bestConfidence = 0.65;
    }
  }

  if (bestConfidence < CONFIDENCE_THRESHOLD) {
    return {
      intent: 'UNKNOWN',
      transcript,
      confidence: bestConfidence,
    };
  }

  const extractedAmount =
    bestIntent === 'SEND_MONEY' ? parseSpokenAmount(transcript) ?? undefined : undefined;
  const extractedPhone =
    bestIntent === 'SEND_MONEY'
      ? parseSpokenMobileNumber(transcript) ?? undefined
      : undefined;
  const extractedUpiId =
    bestIntent === 'SEND_MONEY' ? parseSpokenUpiId(transcript) ?? undefined : undefined;
  const targetLanguage =
    bestIntent === 'CHANGE_LANGUAGE' ? detectTargetLanguage(transcript) : undefined;
  const targetAccountType =
    bestIntent === 'SELECT_ACCOUNT' ? detectTargetAccountType(transcript) : undefined;
  const isTodayQuery =
    bestIntent === 'BUSINESS_SUMMARY' &&
    /(today|ఈరోజు|నేటి|daily)/i.test(transcript);

  return {
    intent: bestIntent,
    transcript,
    confidence: bestConfidence,
    extractedAmount,
    extractedPhone,
    extractedUpiId,
    extractedRecipient: extractedUpiId || extractedPhone,
    targetLanguage,
    targetAccountType,
    isTodayQuery,
  };
}
