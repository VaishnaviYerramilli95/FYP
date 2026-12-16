import { normalizeDigits, validateMobileNumber, validateUpiId } from '../../utils/validation';

const DIGIT_WORDS: Record<string, string> = {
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

const ENGLISH_UNITS: Record<string, number> = {
  zero: 0,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  thirteen: 13,
  fourteen: 14,
  fifteen: 15,
  sixteen: 16,
  seventeen: 17,
  eighteen: 18,
  nineteen: 19,
  twenty: 20,
  thirty: 30,
  forty: 40,
  fifty: 50,
  sixty: 60,
  seventy: 70,
  eighty: 80,
  ninety: 90,
};

const TELUGU_UNIT_VALUES: Array<{ pattern: RegExp; value: number }> = [
  { pattern: /^ఒక$/, value: 1 },
  { pattern: /^రెండు$/, value: 2 },
  { pattern: /^మూడు$/, value: 3 },
  { pattern: /^నాలుగు$/, value: 4 },
  { pattern: /^ఐదు$/, value: 5 },
  { pattern: /^ఆరు$/, value: 6 },
  { pattern: /^ఏడు$/, value: 7 },
  { pattern: /^ఎనిమిది$/, value: 8 },
  { pattern: /^తొమ్మిది$/, value: 9 },
];

const TELUGU_COMPOSITE_VALUES: Array<{ pattern: RegExp; value: number }> = [
  { pattern: /(పది\s*వేలు|పది\s*వేల)/i, value: 10000 },
  { pattern: /(ఐదు\s*వేలు|ఐదు\s*వేల)/i, value: 5000 },
  { pattern: /(మూడు\s*వేలు|మూడు\s*వేల)/i, value: 3000 },
  { pattern: /(రెండు\s*వేలు|రెండు\s*వేల)/i, value: 2000 },
  { pattern: /(ఒక\s*వెయ్యి|వెయ్యి|వేయి)/i, value: 1000 },
  { pattern: /(తొమ్మిది\s*వందలు|తొమ్మిది\s*వందల)/i, value: 900 },
  { pattern: /(ఎనిమిది\s*వందలు|ఎనిమిది\s*వందల)/i, value: 800 },
  { pattern: /(ఏడు\s*వందలు|ఏడు\s*వందల)/i, value: 700 },
  { pattern: /(ఆరు\s*వందలు|ఆరు\s*వందల)/i, value: 600 },
  { pattern: /(ఐదు\s*వందలు|ఐదు\s*వందల)/i, value: 500 },
  { pattern: /(నాలుగు\s*వందలు|నాలుగు\s*వందల)/i, value: 400 },
  { pattern: /(మూడు\s*వందలు|మూడు\s*వందల)/i, value: 300 },
  { pattern: /(రెండు\s*వందలు|రెండు\s*వందల)/i, value: 200 },
  { pattern: /(నూట\s*యాభై)/i, value: 150 },
  { pattern: /(వంద|నూరు)/i, value: 100 },
  { pattern: /(తొంభై)/i, value: 90 },
  { pattern: /(ఎనభై)/i, value: 80 },
  { pattern: /(డెబ్బై)/i, value: 70 },
  { pattern: /(అరవై)/i, value: 60 },
  { pattern: /(యాభై)/i, value: 50 },
  { pattern: /(నలభై)/i, value: 40 },
  { pattern: /(ముప్పై)/i, value: 30 },
  { pattern: /(ఇరవై)/i, value: 20 },
  { pattern: /(పది)/i, value: 10 },
];

function parseEnglishNumberWords(text: string): number | null {
  const words = text
    .toLowerCase()
    .replace(/[^a-z\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

  let total = 0;
  let current = 0;
  let matchedAny = false;

  for (const w of words) {
    if (w in ENGLISH_UNITS) {
      current += ENGLISH_UNITS[w];
      matchedAny = true;
    } else if (w === 'hundred') {
      current = (current === 0 ? 1 : current) * 100;
      matchedAny = true;
    } else if (w === 'thousand') {
      total += (current === 0 ? 1 : current) * 1000;
      current = 0;
      matchedAny = true;
    } else if (w === 'and' && matchedAny) {
      continue;
    } else if (matchedAny) {
      break;
    }
  }

  const finalVal = total + current;
  return matchedAny && finalVal > 0 ? finalVal : null;
}

function parseTeluguNumberWords(text: string): number | null {
  let remaining = text;
  let total = 0;
  let matchedAny = false;

  for (const entry of TELUGU_COMPOSITE_VALUES) {
    if (entry.pattern.test(remaining)) {
      total += entry.value;
      remaining = remaining.replace(entry.pattern, ' ');
      matchedAny = true;
    }
  }

  if (!matchedAny) {
    const tokens = remaining.trim().split(/\s+/);
    for (const tok of tokens) {
      for (const u of TELUGU_UNIT_VALUES) {
        if (u.pattern.test(tok)) {
          return u.value;
        }
      }
    }
  }

  return matchedAny && total > 0 ? total : null;
}

export function parseSpokenAmount(transcript: string): string | null {
  const clean = transcript.trim();
  if (!clean) {
    return null;
  }

  const numericMatches = clean.replace(/,/g, '').match(/\d+(?:\.\d{1,2})?/g);
  if (numericMatches && numericMatches.length > 0) {
    for (const candidate of numericMatches) {
      if (candidate.replace(/\D/g, '').length === 10) {
        continue;
      }
      const parsed = Number.parseFloat(candidate);
      if (!Number.isNaN(parsed) && parsed > 0 && parsed <= 1000000) {
        return Number.isInteger(parsed) ? String(parsed) : parsed.toFixed(2);
      }
    }
  }

  const teluguVal = parseTeluguNumberWords(clean);
  if (teluguVal !== null && teluguVal <= 1000000) {
    return String(teluguVal);
  }

  const englishVal = parseEnglishNumberWords(clean);
  if (englishVal !== null && englishVal <= 1000000) {
    return String(englishVal);
  }

  return null;
}

export function parseSpokenMobileNumber(transcript: string): string | null {
  const clean = transcript.trim();
  if (!clean) {
    return null;
  }

  const tokens = clean.toLowerCase().split(/[\s,-]+/);
  const mappedTokens = tokens.map((tok) => DIGIT_WORDS[tok] ?? tok).join('');

  const exactCleanMatch = clean.match(/(?:^|\D)([6-9]\d{9})(?=$|\D)/);
  if (exactCleanMatch?.[1] && validateMobileNumber(exactCleanMatch[1]) === null) {
    return exactCleanMatch[1];
  }

  const exactMappedMatch = mappedTokens.match(/(?:^|\D)([6-9]\d{9})(?=$|\D)/);
  if (exactMappedMatch?.[1] && validateMobileNumber(exactMappedMatch[1]) === null) {
    return exactMappedMatch[1];
  }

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

const NON_NAME_WORDS = new Set([
  'send',
  'pay',
  'transfer',
  'money',
  'rupees',
  'rs',
  'inr',
  'to',
  'please',
  'me',
  'my',
  'account',
  'hundred',
  'thousand',
  'డబ్బు',
  'డబ్బులు',
  'రూపాయలు',
  'పంపాలి',
  'పంపించాలి',
  'పంపండి',
  'పంపు',
  'వంద',
  'వందలు',
  'వందల',
  'వెయ్యి',
  'వేలు',
  'వేల',
  'ఐదు',
  'రెండు',
  'మూడు',
  'నాలుగు',
  'ఒక',
]);

export function parseSpokenRecipientName(transcript: string): string | null {
  const clean = transcript.trim();
  if (!clean) {
    return null;
  }

  const toMatch = clean.match(/\bto\s+([a-zA-Z]{2,30})\b/i);
  if (toMatch?.[1] && !NON_NAME_WORDS.has(toMatch[1].toLowerCase())) {
    return toMatch[1];
  }

  const payDirectMatch = clean.match(/\b(?:pay|send)\s+([a-zA-Z]{2,30})\b/i);
  if (
    payDirectMatch?.[1] &&
    !NON_NAME_WORDS.has(payDirectMatch[1].toLowerCase()) &&
    !(payDirectMatch[1].toLowerCase() in ENGLISH_UNITS)
  ) {
    return payDirectMatch[1];
  }

  const tokens = clean.split(/\s+/);
  for (const tok of tokens) {
    const trimmedTok = tok.replace(/[.,!?]/g, '');
    if (trimmedTok.length >= 3 && /(?:కు|కి)$/.test(trimmedTok)) {
      const stem = trimmedTok.replace(/(?:కు|కి)$/, '');
      if (stem.length >= 2 && !NON_NAME_WORDS.has(stem) && !/^\d+$/.test(stem)) {
        return stem;
      }
    }
  }

  return null;
}

export function parseSpokenNameOrText(transcript: string): string {
  return transcript.trim().replace(/\s+/g, ' ');
}
