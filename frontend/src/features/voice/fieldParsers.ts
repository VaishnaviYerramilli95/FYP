import { normalizeDigits, validateMobileNumber, validateUpiId } from '../../utils/validation';

const DIGIT_WORDS: Record<string, string> = {
  // English digit words
  zero: '0',
  oh: '0',
  one: '1',
  two: '2',
  three: '3',
  four: '4',
  five: '5',
  six: '6',
  seven: '7',
  eight: '8',
  nine: '9',
  // Telugu digit words
  'సున్నా': '0',
  'ఒకటి': '1',
  'రెండు': '2',
  'మూడు': '3',
  'నాలుగు': '4',
  'ఐదు': '5',
  'ఆరు': '6',
  'ఏడు': '7',
  'ఎనిమిది': '8',
  'తొమ్మిది': '9',
};

const TELUGU_NUMBER_VALUES: Array<{ pattern: RegExp; value: number }> = [
  { pattern: /(ఐదు\s*వేలు|ఐదు\s*వేల|five\s*thousand)/i, value: 5000 },
  { pattern: /(రెండు\s*వేలు|రెండు\s*వేల|two\s*thousand)/i, value: 2000 },
  { pattern: /(ఒక\s*వెయ్యి|వెయ్యి|one\s*thousand|thousand)/i, value: 1000 },
  { pattern: /(ఐదు\s*వందలు|ఐదు\s*వందల|five\s*hundred)/i, value: 500 },
  { pattern: /(మూడు\s*వందలు|మూడు\s*వందల|three\s*hundred)/i, value: 300 },
  { pattern: /(రెండు\s*వందలు|రెండు\s*వందల|two\s*hundred)/i, value: 200 },
  { pattern: /(నూట\s*యాభై|one\s*hundred\s*fifty|one\s*fifty)/i, value: 150 },
  { pattern: /(వంద|నూరు|one\s*hundred|hundred)/i, value: 100 },
  { pattern: /(యాభై|fifty)/i, value: 50 },
  { pattern: /(ఇరవై|twenty)/i, value: 20 },
  { pattern: /(పది|ten)/i, value: 10 },
];

export function parseSpokenAmount(transcript: string): string | null {
  const clean = transcript.trim();
  if (!clean) {
    return null;
  }

  // Prefer explicit numeric amounts such as "500", "250.50", "₹1,200"
  const numericMatches = clean.replace(/,/g, '').match(/\d+(?:\.\d{1,2})?/g);
  if (numericMatches && numericMatches.length > 0) {
    for (const candidate of numericMatches) {
      // Skip 10-digit phone numbers when extracting an amount
      if (candidate.replace(/\D/g, '').length === 10) {
        continue;
      }
      const parsed = Number.parseFloat(candidate);
      if (!Number.isNaN(parsed) && parsed > 0 && parsed <= 1000000) {
        return Number.isInteger(parsed) ? String(parsed) : parsed.toFixed(2);
      }
    }
  }

  for (const entry of TELUGU_NUMBER_VALUES) {
    if (entry.pattern.test(clean)) {
      return String(entry.value);
    }
  }

  return null;
}

export function parseSpokenMobileNumber(transcript: string): string | null {
  const clean = transcript.trim();
  if (!clean) {
    return null;
  }

  const tokens = clean.toLowerCase().split(/[\s,-]+/);
  const mappedTokens = tokens
    .map((tok) => DIGIT_WORDS[tok] ?? tok)
    .join('');

  const digitsOnly = normalizeDigits(mappedTokens);
  const tail10 = digitsOnly.length >= 10 ? digitsOnly.slice(-10) : digitsOnly;
  if (validateMobileNumber(tail10) === null) {
    return tail10;
  }

  const rawDigits = normalizeDigits(clean);
  if (rawDigits.length >= 10) {
    const candidate = rawDigits.slice(-10);
    if (validateMobileNumber(candidate) === null) {
      return candidate;
    }
  }

  return null;
}

export function parseSpokenUpiId(transcript: string): string | null {
  const normalized = transcript
    .trim()
    .toLowerCase()
    .replace(/\s+(at the rate|at|అట్|ఎట్)\s+/g, '@')
    .replace(/\s+(dot|డాట్)\s+/g, '.')
    .replace(/\s+/g, '');

  if (validateUpiId(normalized) === null) {
    return normalized;
  }
  return null;
}

export function parseSpokenNameOrText(transcript: string): string {
  return transcript.trim().replace(/\s+/g, ' ');
}
