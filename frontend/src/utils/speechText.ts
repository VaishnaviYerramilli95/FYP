import { AppLanguage } from '../types';

const HALANT = '్';
const ANUSVARA = 'ం';

const SPEECH_TOKEN_MAP: Record<string, string> = {
  swarpay: 'స్వర్‌పే',
  upi: 'యు పి ఐ',
  qr: 'క్యూ ఆర్',
  id: 'ఐ డి',
  pin: 'పిన్',
  otp: 'ఓ టి పి',
  inr: 'రూపాయలు',
  ist: 'ఐ ఎస్ టి',
  ok: 'ఓకే',
  axl: 'యాక్సిల్',
  ybl: 'వై బి ఎల్',
  ibl: 'ఐ బి ఎల్',
  okaxis: 'ఓకే యాక్సిస్',
  okicici: 'ఓకే ఐసిఐసిఐ',
  oksbi: 'ఓకే ఎస్ బి ఐ',
  okhdfcbank: 'ఓకే హెచ్ డి ఎఫ్ సి బ్యాంక్',
  paytm: 'పేటీఎం',
  phonepe: 'ఫోన్‌పే',
  gpay: 'జీపే',
  mcc: 'ఎం సి సి',
};

const STANDALONE_VOWELS: Array<[string, string]> = [
  ['aa', 'ఆ'],
  ['ai', 'ఐ'],
  ['au', 'ఔ'],
  ['ou', 'ఔ'],
  ['ee', 'ఈ'],
  ['oo', 'ఊ'],
  ['ea', 'ఈ'],
  ['ei', 'ఏ'],
  ['ae', 'ఏ'],
  ['a', 'అ'],
  ['e', 'ఎ'],
  ['i', 'ఇ'],
  ['o', 'ఒ'],
  ['u', 'ఉ'],
];

const VOWEL_MATRAS: Array<[string, string]> = [
  ['aa', 'ా'],
  ['ai', 'ై'],
  ['au', 'ౌ'],
  ['ou', 'ౌ'],
  ['ee', 'ీ'],
  ['oo', 'ూ'],
  ['ea', 'ీ'],
  ['ei', 'ే'],
  ['ae', 'ే'],
  ['a', ''],
  ['e', 'ె'],
  ['i', 'ి'],
  ['o', 'ొ'],
  ['u', 'ు'],
];

const MULTI_CONSONANTS: Array<[string, string]> = [
  ['ksh', 'క్ష'],
  ['shn', 'ష్ణ'],
  ['chh', 'ఛ'],
  ['rr', 'ర్ర'],
  ['ll', 'ల్ల'],
  ['mm', 'మ్మ'],
  ['nn', 'న్న'],
  ['kk', 'క్క'],
  ['pp', 'ప్ప'],
  ['tt', 'ట్ట'],
  ['dd', 'డ్డ'],
  ['ss', 'స్స'],
  ['vv', 'వ్వ'],
  ['bb', 'బ్బ'],
  ['gg', 'గ్గ'],
  ['yy', 'య్య'],
  ['zz', 'జ్జ'],
  ['ch', 'చ'],
  ['sh', 'ష'],
  ['kh', 'ఖ'],
  ['gh', 'ఘ'],
  ['jh', 'ఝ'],
  ['th', 'త'],
  ['dh', 'ధ'],
  ['bh', 'భ'],
  ['ph', 'ఫ'],
];

const SINGLE_CONSONANTS: Record<string, string> = {
  k: 'క',
  g: 'గ',
  j: 'జ',
  t: 'ట',
  d: 'ద',
  n: 'న',
  p: 'ప',
  b: 'బ',
  m: 'మ',
  y: 'య',
  r: 'ర',
  l: 'ల',
  v: 'వ',
  w: 'వ',
  s: 'స',
  h: 'హ',
  f: 'ఫ',
  z: 'జ',
  q: 'క',
};

const NASAL_FOLLOWERS = new Set(['k', 'g', 'c', 'j', 't', 'd', 'p', 'b']);

function isVowelChar(ch: string | undefined): boolean {
  return Boolean(ch && 'aeiou'.includes(ch));
}

function matchFromList(
  word: string,
  pos: number,
  table: Array<[string, string]>
): [string, string] | null {
  for (const [key, val] of table) {
    if (word.startsWith(key, pos)) {
      return [key, val];
    }
  }
  return null;
}

function readConsonant(word: string, pos: number): [string, string] | null {
  if (word.startsWith('cc', pos)) {
    const after = word[pos + 2];
    return ['cc', after && 'eiy'.includes(after) ? 'క్స' : 'క్క'];
  }

  const multi = matchFromList(word, pos, MULTI_CONSONANTS);
  if (multi) {
    return multi;
  }

  const ch = word[pos];
  if (ch === 'c') {
    const next = word[pos + 1];
    return ['c', next && 'eiy'.includes(next) ? 'స' : 'క'];
  }
  if (ch === 'x') {
    return ['x', pos === 0 ? 'జ' : `క${HALANT}స`];
  }
  if (SINGLE_CONSONANTS[ch]) {
    return [ch, SINGLE_CONSONANTS[ch]];
  }
  return null;
}

export function transliterateLatinWordToTelugu(rawWord: string): string {
  const lower = rawWord.trim().toLowerCase();
  if (!lower) {
    return '';
  }

  const mapped = SPEECH_TOKEN_MAP[lower];
  if (mapped) {
    return mapped;
  }

  if (/^\d+$/.test(lower)) {
    return lower;
  }

  let result = '';
  let i = 0;

  while (i < lower.length) {
    if (
      (i === 0 || !isVowelChar(lower[i - 1])) &&
      (lower.startsWith('shri', i) || lower.startsWith('sri', i))
    ) {
      const prefixLen = lower.startsWith('shri', i) ? 4 : 3;
      const after = lower[i + prefixLen];
      if (!isVowelChar(after)) {
        result += 'శ్రీ';
        i += prefixLen;
        continue;
      }
    }

    if (lower.startsWith('aiah', i) && i + 4 === lower.length) {
      result += i === 0 ? 'అయ్య' : 'య్య';
      i += 4;
      continue;
    }

    if (lower.startsWith('iah', i) && i + 3 === lower.length && i > 0) {
      result += 'య్య';
      i += 3;
      continue;
    }

    const consMatch = readConsonant(lower, i);
    if (consMatch) {
      const [consKey, consGlyph] = consMatch;

      if (
        (consKey === 'n' || consKey === 'm') &&
        i > 0 &&
        NASAL_FOLLOWERS.has(lower[i + 1] || '')
      ) {
        result += ANUSVARA;
        i += 1;
        continue;
      }

      i += consKey.length;

      if (
        lower[i] === 'y' &&
        i + 1 === lower.length &&
        consKey !== 'y'
      ) {
        result += `${consGlyph}ి`;
        i += 1;
        continue;
      }

      if (lower.startsWith('aiah', i) && i + 4 === lower.length) {
        result += `${consGlyph}య్య`;
        i += 4;
        continue;
      }

      if (lower.startsWith('iah', i) && i + 3 === lower.length) {
        result += `${consGlyph}య్య`;
        i += 3;
        continue;
      }

      const vowelMatch = matchFromList(lower, i, VOWEL_MATRAS);
      if (vowelMatch) {
        const [vKey, matra] = vowelMatch;
        if (vKey === 'a' && lower[i + 1] === 'y' && !isVowelChar(lower[i + 2])) {
          result += `${consGlyph}య${HALANT}`;
          i += 2;
          continue;
        }
        result += `${consGlyph}${matra}`;
        i += vKey.length;
      } else {
        result += `${consGlyph}${HALANT}`;
      }
      continue;
    }

    const standaloneVowel = matchFromList(lower, i, STANDALONE_VOWELS);
    if (standaloneVowel) {
      const [vKey, vGlyph] = standaloneVowel;
      if (vKey === 'a' && lower[i + 1] === 'y' && !isVowelChar(lower[i + 2])) {
        result += `అయ${HALANT}`;
        i += 2;
        continue;
      }
      result += vGlyph;
      i += vKey.length;
      continue;
    }

    result += lower[i];
    i += 1;
  }

  return result;
}

const DIGIT_WORDS_EN: Record<string, string> = {
  '0': 'zero',
  '1': 'one',
  '2': 'two',
  '3': 'three',
  '4': 'four',
  '5': 'five',
  '6': 'six',
  '7': 'seven',
  '8': 'eight',
  '9': 'nine',
};

const DIGIT_WORDS_TE: Record<string, string> = {
  '0': 'సున్నా',
  '1': 'ఒకటి',
  '2': 'రెండు',
  '3': 'మూడు',
  '4': 'నాలుగు',
  '5': 'ఐదు',
  '6': 'ఆరు',
  '7': 'ఏడు',
  '8': 'ఎనిమిది',
  '9': 'తొమ్మిది',
};

export function formatPhoneNumberForSpeech(
  phoneNumber: string,
  language: AppLanguage
): string {
  const digits = String(phoneNumber || '').replace(/\D/g, '');
  if (!digits) {
    return '';
  }

  const wordMap = language === 'te' ? DIGIT_WORDS_TE : DIGIT_WORDS_EN;
  const words = digits
    .split('')
    .map((digit) => wordMap[digit])
    .filter(Boolean);

  if (words.length === 0) {
    return '';
  }

  if (language === 'en') {
    const first = words[0];
    words[0] = `${first.charAt(0).toUpperCase()}${first.slice(1)}`;
  }

  return `${words.join(', ')}.`;
}

export function formatUpiHandleForSpeech(
  upiId: string,
  language: AppLanguage
): string {
  const trimmed = upiId.trim();
  const match = /^([A-Za-z0-9._-]+)@([A-Za-z0-9.-]+)$/.exec(trimmed);
  if (!match) {
    return trimmed;
  }
  const [, left, right] = match;
  const spokenLeft = /^0?\d{10}$/.test(left)
    ? formatPhoneNumberForSpeech(left, language).replace(/\.$/, '')
    : left;
  if (language === 'te') {
    return `${spokenLeft} ఎట్ ${right}`;
  }
  return `${spokenLeft} at ${right}`;
}

export function prepareSpeechText(text: string, language: AppLanguage): string {
  const trimmed = text.trim();
  if (!trimmed || language !== 'te') {
    return trimmed;
  }

  const withUpiSeparator = trimmed.replace(
    /([A-Za-z0-9._-]+)@([A-Za-z0-9.-]+)/g,
    (_, left: string, right: string) => {
      const spokenLeft = /^0?\d{10}$/.test(left)
        ? formatPhoneNumberForSpeech(left, 'te').replace(/\.$/, '')
        : left;
      return `${spokenLeft} ఎట్ ${right}`;
    }
  );

  return withUpiSeparator.replace(/[A-Za-z]+/g, (word) =>
    transliterateLatinWordToTelugu(word)
  );
}
