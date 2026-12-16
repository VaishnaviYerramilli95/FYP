import { AccountType, AppLanguage } from '../../types';
import {
  parseSpokenAmount,
  parseSpokenMobileNumber,
  parseSpokenRecipientName,
  parseSpokenUpiId,
} from './fieldParsers';
import { VoiceCommandIntent, VoiceCommandMatch } from './types';

interface IntentRule {
  intent: Exclude<VoiceCommandIntent, 'UNKNOWN'>;
  strongPatterns: RegExp[];
  weakPatterns: RegExp[];
}

function normalizeTranscript(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ');
}

const INTENT_RULES: IntentRule[] = [
  {
    intent: 'CHANGE_LANGUAGE',
    strongPatterns: [
      /(తెలుగు\s*భాషలో\s*మార్చు|తెలుగులో\s*మార్చు|తెలుగులో\s*మాట్లాడండి|తెలుగు\s*పెట్టు|ఇంగ్లీష్\s*భాషలో\s*మార్చు|ఇంగ్లీష్లో\s*మార్చు|ఇంగ్లీష్లో\s*మాట్లాడండి)/i,
      /(switch\s+to\s+(telugu|english)|change\s+language(\s+to\s+(telugu|english))?|use\s+(telugu|english)|speak\s+in\s+(telugu|english))/i,
    ],
    weakPatterns: [/(భాష\s*మార్చు|change\s+language|language)/i],
  },
  {
    intent: 'SELECT_ACCOUNT',
    strongPatterns: [
      /((?:వ్యాపార|బిజినెస్|కరెంట్|వ్యక్తిగత|పర్సనల్|పొదుపు|సేవింగ్స్)\s*(?:ఖాతా|అకౌంట్)\s*(?:ఎంచుకో|పెట్టు|మార్చు|సెలెక్ట్)|(?:ఖాతా|అకౌంట్)\s*మార్చు)/i,
      /(select|switch|choose)\s+(my\s+)?(personal|business|savings|current)\s+account/i,
      /(switch\s+account|select\s+account)/i,
    ],
    weakPatterns: [],
  },
  {
    intent: 'MANAGE_ACCOUNTS',
    strongPatterns: [
      /(నా\s*(?:ఖాతాలు|అకౌంట్స్)\s*చూపించు|(?:ఖాతాలు|అకౌంట్స్)\s*చూపించు|ఖాతాల\s*నిర్వహణ|కొత్త\s*(?:ఖాతా|అకౌంట్)\s*జతచేయి)/i,
      /(manage\s+(my\s+)?accounts|my\s+accounts|show\s+(my\s+)?accounts|add\s+account|bank\s+accounts)/i,
    ],
    weakPatterns: [/(ఖాతాలు|అకౌంట్స్|accounts)/i],
  },
  {
    intent: 'BUSINESS_SUMMARY',
    strongPatterns: [
      /(ఈరోజు\s*వ్యాపార\s*(?:ఆదాయం|ఖర్చులు|సారాంశం|వివరాలు)|నేటి\s*వ్యాపార\s*(?:ఆదాయం|ఖర్చులు|సారాంశం)|ఈరోజు\s*(?:ఖర్చులు\s*ఎంత|నికర\s*బ్యాలెన్స్|ఎన్ని\s*లావాదేవీలు)|వ్యాపార\s*(?:సారాంశం|వివరాలు|ఆదాయం|ఖర్చులు)|రోజువారీ\s*వ్యాపారం)/i,
      /(today'?s\s+business\s+(?:summary|income|expenses)|show\s+today'?s\s+business\s+summary|give\s+me\s+today'?s\s+business\s+summary|what\s+is\s+today'?s\s+business\s+income|tell\s+me\s+today'?s\s+expenses|what\s+is\s+(?:my\s+)?net\s+balance\s+today|net\s+balance\s+today|how\s+many\s+transactions\s+(?:happened\s+)?today|daily\s+business\s+summary|business\s+summary|shop\s+summary|business\s+income|business\s+expenses)/i,
    ],
    weakPatterns: [/(వ్యాపార|వ్యాపారం|business)/i],
  },
  {
    intent: 'OPEN_TUTORIAL',
    strongPatterns: [
      /(ట్యుటోరియల్\s*(?:మళ్లీ\s*|మళ్ళీ\s*)?చూపించు|మార్గదర్శి\s*(?:మళ్లీ\s*|మళ్ళీ\s*)?(?:చూపించు|తెరువు)|ఎలా\s*వాడాలో\s*చూపించు)/i,
      /(open\s+tutorial|show\s+tutorial|start\s+tutorial|open\s+guidance|replay\s+tutorial|guide\s+me)/i,
    ],
    weakPatterns: [/(ట్యుటోరియల్|మార్గదర్శి|tutorial|guidance)/i],
  },
  {
    intent: 'OPEN_HOME',
    strongPatterns: [
      /(హోమ్‌కు\s*వెళ్ళు|హోమ్\s*చూపించు|హోమ్\s*స్క్రీన్|మొదటి\s*పేజీకి\s*వెళ్ళు)/i,
      /(go\s+to\s+home|open\s+home|home\s+screen|back\s+to\s+home)/i,
    ],
    weakPatterns: [/(హోమ్|home)/i],
  },
  {
    intent: 'SCAN_QR',
    strongPatterns: [
      /((?:క్యూఆర్|QR)\s*(?:కోడ్\s*)?స్కాన్\s*(?:చేయి|చేయాలి|చేయండి)|స్కాన్\s*(?:క్యూఆర్|QR)|స్కాన్\s*చేసి\s*చెల్లించు)/i,
      /(scan\s*qr(\s*code)?|open\s+qr\s*scanner|pay\s+by\s*qr)/i,
    ],
    weakPatterns: [/(క్యూఆర్|qr|స్కాన్|scan)/i],
  },
  {
    intent: 'CHECK_BALANCE',
    strongPatterns: [
      /(నా\s*(?:అకౌంట్\s*|ఖాతా\s*)?బ్యాలెన్స్\s*(?:ఎంత|చూపించు|చెప్పు)|బ్యాలెన్స్\s*(?:చూపించు|చెప్పు|ఎంత|తెలుసుకోవాలి)|డబ్బులు\s*ఎంత\s*ఉన్నాయి)/i,
      /(check\s+(my\s+)?balance|what\s+is\s+(my\s+)?balance|show\s+(my\s+)?balance|balance\s+enquiry)/i,
    ],
    weakPatterns: [/(బ్యాలెన్స్|balance)/i],
  },
  {
    intent: 'TRANSACTION_HISTORY',
    strongPatterns: [
      /(నా\s*(?:లావాదేవీలు|ట్రాన్సాక్షన్స్)\s*చూపించు|లావాదేవీల\s*చరిత్ర|(?:ట్రాన్సాక్షన్|లావాదేవీ)\s*(?:హిస్టరీ|చరిత్ర)\s*చూపించు|(?:లావాదేవీలు|ట్రాన్సాక్షన్స్)\s*చూపించు|పాత\s*చెల్లింపులు)/i,
      /(show\s+(my\s+)?(?:transaction\s+history|transactions)|transaction\s+history|recent\s+transactions|payment\s+history|my\s+transactions)/i,
    ],
    weakPatterns: [/(లావాదేవీలు|లావాదేవీ|ట్రాన్సాక్షన్స్|ట్రాన్సాక్షన్|హిస్టరీ|చరిత్ర|history|transactions)/i],
  },
  {
    intent: 'SEND_MONEY',
    strongPatterns: [
      /(డబ్బులు\s*(?:పంపాలి|పంపించు|పంపండి|పంపు)|డబ్బు\s*(?:పంపాలి|పంపించు|పంపండి|పంపు)|రూపాయలు\s*(?:పంపించాలి|పంపాలి|పంపించు)|చెల్లింపు\s*చేయాలి)/i,
      /(send\s+money|transfer\s+money|send\s+\d+|send\s+[a-z\s]+rupees|pay\s+\d+|pay\s+to\s+)/i,
    ],
    weakPatterns: [/(పంపించాలి|పంపించు|పంపాలి|పంపు|send|transfer|pay)/i],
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
  if (
    lower.includes('వ్యాపార') ||
    lower.includes('బిజినెస్') ||
    lower.includes('కరెంట్') ||
    lower.includes('current') ||
    lower.includes('business')
  ) {
    return 'current';
  }
  if (
    lower.includes('వ్యక్తిగత') ||
    lower.includes('పర్సనల్') ||
    lower.includes('పొదుపు') ||
    lower.includes('సేవింగ్స్') ||
    lower.includes('savings') ||
    lower.includes('personal')
  ) {
    return 'savings';
  }
  return undefined;
}

export function matchVoiceIntent(rawTranscript: string): VoiceCommandMatch {
  const transcript = normalizeTranscript(rawTranscript);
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
    bestIntent === 'SEND_MONEY'
      ? parseSpokenAmount(transcript) ?? undefined
      : undefined;
  const extractedPhone =
    bestIntent === 'SEND_MONEY'
      ? parseSpokenMobileNumber(transcript) ?? undefined
      : undefined;
  const extractedUpiId =
    bestIntent === 'SEND_MONEY'
      ? parseSpokenUpiId(transcript) ?? undefined
      : undefined;
  const extractedRecipientName =
    bestIntent === 'SEND_MONEY'
      ? parseSpokenRecipientName(transcript) ?? undefined
      : undefined;
  const targetLanguage =
    bestIntent === 'CHANGE_LANGUAGE'
      ? detectTargetLanguage(transcript)
      : undefined;
  const targetAccountType =
    bestIntent === 'SELECT_ACCOUNT'
      ? detectTargetAccountType(transcript)
      : undefined;
  const isTodayQuery =
    bestIntent === 'BUSINESS_SUMMARY' &&
    /(today|ఈరోజు|నేటి|daily)/i.test(transcript);
  let businessMetricFocus: VoiceCommandMatch['businessMetricFocus'];
  if (bestIntent === 'BUSINESS_SUMMARY') {
    if (/expense|ఖర్చు/i.test(transcript)) {
      businessMetricFocus = 'expenses';
    } else if (/net\s*balance|నికర/i.test(transcript)) {
      businessMetricFocus = 'net_balance';
    } else if (/how\s*many|count|ఎన్ని/i.test(transcript)) {
      businessMetricFocus = 'count';
    } else if (/(income|ఆదాయం)/i.test(transcript) && !/(summary|సారాంశం)/i.test(transcript)) {
      businessMetricFocus = 'income';
    } else {
      businessMetricFocus = 'all';
    }
  }

  return {
    intent: bestIntent,
    transcript,
    confidence: bestConfidence,
    extractedAmount,
    extractedPhone,
    extractedUpiId,
    extractedRecipientName,
    extractedRecipient: extractedUpiId || extractedPhone || extractedRecipientName,
    targetLanguage,
    targetAccountType,
    isTodayQuery,
    businessMetricFocus,
  };
}
