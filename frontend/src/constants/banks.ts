import { ImageSourcePropType } from 'react-native';

export interface IndianBankDefinition {
  id: string;
  name: string;
  shortName: string;
  aliases: string[];
  logo?: ImageSourcePropType;
}

export const INDIAN_BANKS: IndianBankDefinition[] = [
  {
    id: 'sbi',
    name: 'State Bank of India',
    shortName: 'SBI',
    aliases: ['state bank of india', 'sbi', 'state bank'],
    logo: require('../../assets/banks/sbi.png'),
  },
  {
    id: 'hdfc',
    name: 'HDFC Bank',
    shortName: 'HDFC',
    aliases: ['hdfc bank', 'hdfc'],
    logo: require('../../assets/banks/hdfc.png'),
  },
  {
    id: 'icici',
    name: 'ICICI Bank',
    shortName: 'ICICI',
    aliases: ['icici bank', 'icici'],
    logo: require('../../assets/banks/icici.png'),
  },
  {
    id: 'axis',
    name: 'Axis Bank',
    shortName: 'Axis Bank',
    aliases: ['axis bank', 'axis'],
    logo: require('../../assets/banks/axis.png'),
  },
  {
    id: 'pnb',
    name: 'Punjab National Bank',
    shortName: 'PNB',
    aliases: ['punjab national bank', 'pnb'],
    logo: require('../../assets/banks/pnb.png'),
  },
  {
    id: 'canara',
    name: 'Canara Bank',
    shortName: 'Canara Bank',
    aliases: ['canara bank', 'canara'],
    logo: require('../../assets/banks/canara.png'),
  },
  {
    id: 'union',
    name: 'Union Bank of India',
    shortName: 'Union Bank',
    aliases: ['union bank of india', 'union bank', 'ubi'],
    logo: require('../../assets/banks/union.png'),
  },
  {
    id: 'bob',
    name: 'Bank of Baroda',
    shortName: 'Bank of Baroda',
    aliases: ['bank of baroda', 'bob', 'baroda'],
    logo: require('../../assets/banks/bob.png'),
  },
  {
    id: 'kotak',
    name: 'Kotak Mahindra Bank',
    shortName: 'Kotak Bank',
    aliases: ['kotak mahindra bank', 'kotak', 'kotak mahindra'],
    logo: require('../../assets/banks/kotak.png'),
  },
  {
    id: 'indian',
    name: 'Indian Bank',
    shortName: 'Indian Bank',
    aliases: ['indian bank'],
    logo: require('../../assets/banks/indian.png'),
  },
  {
    id: 'idfc',
    name: 'IDFC FIRST Bank',
    shortName: 'IDFC FIRST',
    aliases: ['idfc first bank', 'idfc first', 'idfc'],
    logo: require('../../assets/banks/idfc.png'),
  },
  {
    id: 'federal',
    name: 'Federal Bank',
    shortName: 'Federal Bank',
    aliases: ['federal bank', 'federal'],
    logo: require('../../assets/banks/federal.png'),
  },
  {
    id: 'sib',
    name: 'South Indian Bank',
    shortName: 'South Indian Bank',
    aliases: ['south indian bank', 'sib'],
    logo: require('../../assets/banks/sib.png'),
  },
  {
    id: 'other',
    name: 'Other Banks',
    shortName: 'Other Banks',
    aliases: ['other banks', 'other'],
  },
];

export function findBankDefinition(
  bankId?: string | null,
  bankName?: string | null
): IndianBankDefinition | undefined {
  const cleanId = bankId?.trim().toLowerCase();
  if (cleanId) {
    const byId = INDIAN_BANKS.find((b) => b.id === cleanId);
    if (byId) {
      return byId;
    }
  }

  const cleanName = bankName?.trim().toLowerCase();
  if (cleanName) {
    return INDIAN_BANKS.find(
      (b) =>
        b.id !== 'other' &&
        (b.name.toLowerCase() === cleanName ||
          b.aliases.some((alias) => cleanName.includes(alias)))
    );
  }

  return undefined;
}
