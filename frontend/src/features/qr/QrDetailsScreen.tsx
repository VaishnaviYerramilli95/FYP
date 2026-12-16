import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  PrimaryButton,
  ScreenContainer,
  VoiceActionButton,
} from '../../components';
import { useAuth } from '../../context/AuthContext';
import { useBankAccounts } from '../../context/BankAccountContext';
import { useLanguage } from '../../context/LanguageContext';
import {
  businessService,
  isApiConfigured,
  transactionService,
} from '../../services/api';
import { formatAmountForSpeech } from '../../services/speech';
import { AppScreenProps } from '../../types';
import { COLORS, RADII, SPACING, TYPOGRAPHY } from '../../utils/theme';
import { formatCurrencyINR } from '../../utils/validation';
import {
  classifyScannedQrAccount,
  VerifiedBackendQrMatch,
} from './qrAccountClassifier';

export const QrDetailsScreen: React.FC<AppScreenProps<'QrDetails'>> = ({
  navigation,
  route,
}) => {
  const { recipient } = route.params;
  const { isAuthenticated, isDemoPreview } = useAuth();
  const { accounts } = useBankAccounts();
  const { language, t } = useLanguage();
  const [backendMatch, setBackendMatch] =
    useState<VerifiedBackendQrMatch | null>(null);
  const [isExternalUpi, setIsExternalUpi] = useState(false);

  useEffect(() => {
    let active = true;
    const upiId = recipient.upiId?.trim();
    if (!upiId || !isAuthenticated || isDemoPreview || !isApiConfigured()) {
      setBackendMatch(null);
      setIsExternalUpi(false);
      return;
    }

    const locallyMatched = accounts.some(
      (acc) => acc.upiId && acc.upiId.trim().toLowerCase() === upiId.toLowerCase()
    );
    if (locallyMatched) {
      setBackendMatch(null);
      setIsExternalUpi(false);
      return;
    }

    businessService
      .matchOwnQrAccount(upiId)
      .then((res) => {
        if (!active) return;
        if (res.matched && res.account_type) {
          setBackendMatch({
            matched: true,
            accountType: res.account_type,
            accountId: res.account_id ?? undefined,
            displayName: res.display_name ?? undefined,
          });
          setIsExternalUpi(false);
        } else {
          setBackendMatch(null);
          void transactionService
            .lookupRecipient({ upi_id: upiId })
            .then((lookupRes) => {
              if (!active) return;
              setIsExternalUpi(!lookupRes.found && lookupRes.recipient_type === 'external_upi');
            })
            .catch(() => {
              if (active) setIsExternalUpi(false);
            });
        }
      })
      .catch(() => {
        if (active) {
          setBackendMatch(null);
        }
      });

    return () => {
      active = false;
    };
  }, [recipient.upiId, accounts, isAuthenticated, isDemoPreview]);

  const classification = useMemo(
    () => classifyScannedQrAccount(recipient, accounts, backendMatch),
    [recipient, accounts, backendMatch]
  );

  const accountTypeLabel =
    classification.accountTypeStatus === 'savings'
      ? t.qr.typePersonal
      : classification.accountTypeStatus === 'current'
        ? t.qr.typeBusiness
        : t.qr.typeUnknown;

  const verificationExplanation =
    classification.verificationSource === 'own_account'
      ? `${t.qr.verificationOwnAccount}${
          classification.matchedOwnAccountName
            ? ` (${classification.matchedOwnAccountName})`
            : ''
        }`
      : classification.verificationSource === 'backend_verified'
        ? t.qr.verificationBackend
        : classification.verificationSource === 'merchant_metadata'
          ? t.qr.verificationMerchantMetadata
          : t.qr.verificationUnknownNote;

  const payeeNameDisplay = recipient.merchantName || t.qr.notAvailableValue;
  const upiDisplay =
    recipient.upiId || recipient.phone || t.qr.notAvailableValue;
  const amountDisplay = recipient.presetAmount
    ? formatCurrencyINR(recipient.presetAmount)
    : t.qr.notSpecifiedValue;
  const currencyDisplay = recipient.currency || t.qr.notAvailableValue;
  const noteDisplay = recipient.note || t.qr.notAvailableValue;
  const mccDisplay = recipient.merchantCategoryCode || t.qr.notAvailableValue;
  const providerDisplay = recipient.providerHint || t.qr.notAvailableValue;

  const speechSummary = useMemo(() => {
    const amountSpeech = recipient.presetAmount
      ? formatAmountForSpeech(recipient.presetAmount, language)
      : t.qr.notSpecifiedValue;
    return `${t.qr.detailsScreenTitle}. ${t.qr.payeeNameLabel}: ${payeeNameDisplay}. ${t.qr.upiLabel}: ${upiDisplay}. ${t.qr.qrTypeLabel}: ${accountTypeLabel}. ${t.qr.amountLabel}: ${amountSpeech}. ${t.qr.statusLabel}: ${t.qr.statusValidBadge}.`;
  }, [
    accountTypeLabel,
    language,
    payeeNameDisplay,
    recipient.presetAmount,
    t.qr,
    upiDisplay,
  ]);

  const handleSendMoney = () => {
    navigation.navigate('SendMoney', {
      recipientUpiId: recipient.upiId,
      recipientPhone: recipient.phone,
      recipientName: recipient.merchantName,
      presetAmount: recipient.presetAmount,
      note: recipient.note,
    });
  };

  return (
    <ScreenContainer>
      <View style={styles.heroCard}>
        <View style={styles.statusBadge}>
          <Ionicons
            name="checkmark-circle"
            size={20}
            color={COLORS.secondaryDark}
          />
          <Text style={styles.statusBadgeText}>{t.qr.statusValidBadge}</Text>
        </View>
        <Text style={styles.title}>{t.qr.detailsScreenTitle}</Text>
        <Text style={styles.subtitle}>{t.qr.detailsSubtitle}</Text>

        <View style={styles.highlightBox}>
          <Text style={styles.highlightName}>{payeeNameDisplay}</Text>
          <Text style={styles.highlightUpi}>{upiDisplay}</Text>
        </View>
      </View>

      <VoiceActionButton
        mode="speak"
        label={t.qr.readDetailsAloud}
        textToSpeak={speechSummary}
        style={styles.buttonGap}
      />

      <View style={styles.detailsCard}>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>{t.qr.payeeNameLabel}</Text>
          <Text style={styles.detailValue}>{payeeNameDisplay}</Text>
        </View>

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>{t.qr.upiLabel}</Text>
          <Text style={styles.detailValue}>{upiDisplay}</Text>
        </View>

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>{t.qr.qrTypeLabel}</Text>
          <View
            style={[
              styles.typePill,
              classification.accountTypeStatus === 'current'
                ? styles.typeBusinessPill
                : classification.accountTypeStatus === 'savings'
                  ? styles.typePersonalPill
                  : styles.typeUnknownPill,
            ]}
          >
            <Text
              style={[
                styles.typePillText,
                classification.accountTypeStatus === 'current'
                  ? styles.typeBusinessText
                  : classification.accountTypeStatus === 'savings'
                    ? styles.typePersonalText
                    : styles.typeUnknownText,
              ]}
            >
              {accountTypeLabel}
            </Text>
          </View>
        </View>

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>{t.qr.amountLabel}</Text>
          <Text style={styles.detailValue}>{amountDisplay}</Text>
        </View>

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>{t.qr.currencyLabel}</Text>
          <Text style={styles.detailValue}>{currencyDisplay}</Text>
        </View>

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>{t.qr.noteLabel}</Text>
          <Text style={styles.detailValue}>{noteDisplay}</Text>
        </View>

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>{t.qr.merchantCategoryLabel}</Text>
          <Text style={styles.detailValue}>{mccDisplay}</Text>
        </View>

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>{t.qr.providerHintLabel}</Text>
          <Text style={styles.detailValue}>{providerDisplay}</Text>
        </View>
      </View>

      <View style={styles.infoBox}>
        <Text style={styles.infoText}>{verificationExplanation}</Text>
      </View>

      {isExternalUpi ? (
        <View style={styles.infoBox}>
          <Text style={styles.externalTitle}>{t.sendMoney.externalUpiBadge}</Text>
          <Text style={styles.infoText}>{t.sendMoney.externalUpiNotice}</Text>
        </View>
      ) : null}

      <View style={styles.infoBox}>
        <Text style={styles.infoText}>{t.qr.privacyDisclosureNote}</Text>
      </View>

      <PrimaryButton
        title={t.qr.sendMoneyAction}
        iconName="send-outline"
        onPress={handleSendMoney}
        variant="secondary"
        style={styles.buttonGap}
      />

      <PrimaryButton
        title={t.qr.scanAgainBtn}
        iconName="qr-code-outline"
        onPress={() => navigation.navigate('ScanQR')}
        variant="outline"
        style={styles.buttonGap}
      />

      <PrimaryButton
        title={t.qr.doneAction}
        iconName="home-outline"
        onPress={() => navigation.navigate('Home')}
        variant="primary"
      />
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  heroCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
    alignItems: 'center',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.secondaryLight,
    borderRadius: RADII.full,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    marginBottom: SPACING.sm,
  },
  statusBadgeText: {
    ...TYPOGRAPHY.caption,
    fontWeight: '700',
    color: COLORS.secondaryDark,
  },
  title: {
    ...TYPOGRAPHY.heading,
    textAlign: 'center',
    marginBottom: 4,
  },
  subtitle: {
    ...TYPOGRAPHY.caption,
    textAlign: 'center',
    marginBottom: SPACING.md,
  },
  highlightBox: {
    width: '100%',
    backgroundColor: COLORS.primaryLight,
    borderRadius: RADII.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.primary,
    alignItems: 'center',
  },
  highlightName: {
    ...TYPOGRAPHY.heading,
    color: COLORS.primaryDark,
    textAlign: 'center',
  },
  highlightUpi: {
    ...TYPOGRAPHY.subheading,
    color: COLORS.primary,
    marginTop: 4,
    textAlign: 'center',
  },
  detailsCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: SPACING.sm,
  },
  detailLabel: {
    ...TYPOGRAPHY.caption,
    fontSize: 14,
    flexShrink: 0,
  },
  detailValue: {
    ...TYPOGRAPHY.body,
    fontWeight: '600',
    textAlign: 'right',
    flex: 1,
  },
  typePill: {
    borderRadius: RADII.full,
    paddingHorizontal: SPACING.md,
    paddingVertical: 4,
    borderWidth: 1,
  },
  typeBusinessPill: {
    backgroundColor: COLORS.secondaryLight,
    borderColor: COLORS.secondary,
  },
  typePersonalPill: {
    backgroundColor: COLORS.primaryLight,
    borderColor: COLORS.primary,
  },
  typeUnknownPill: {
    backgroundColor: COLORS.background,
    borderColor: COLORS.border,
  },
  typePillText: {
    ...TYPOGRAPHY.caption,
    fontWeight: '700',
  },
  typeBusinessText: {
    color: COLORS.secondaryDark,
  },
  typePersonalText: {
    color: COLORS.primaryDark,
  },
  typeUnknownText: {
    color: COLORS.textSecondary,
  },
  infoBox: {
    backgroundColor: COLORS.primaryLight,
    borderRadius: RADII.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.primary,
    marginBottom: SPACING.md,
  },
  infoText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.primaryDark,
  },
  externalTitle: {
    ...TYPOGRAPHY.subheading,
    fontSize: 15,
    color: COLORS.primaryDark,
    marginBottom: 4,
  },
  buttonGap: {
    marginBottom: SPACING.sm,
  },
});
