import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  BankLogo,
  ErrorMessage,
  PrimaryButton,
  ScreenContainer,
  VoiceActionButton,
} from '../../components';
import { useAuth } from '../../context/AuthContext';
import { useBankAccounts } from '../../context/BankAccountContext';
import { useLanguage } from '../../context/LanguageContext';
import { AppScreenProps } from '../../types';
import { COLORS, RADII, SPACING, TYPOGRAPHY } from '../../utils/theme';
import { formatCurrencyINR } from '../../utils/validation';

type HomeTileRoute =
  | 'SendMoney'
  | 'Balance'
  | 'TransactionHistory'
  | 'BusinessSummary'
  | 'Help'
  | 'Tutorial'
  | 'ManageAccounts';

interface DashboardTile {
  title: string;
  subtitle: string;
  route: HomeTileRoute;
  icon: keyof typeof Ionicons.glyphMap;
  accent: string;
  bgTint: string;
}

export const HomeScreen: React.FC<AppScreenProps<'Home'>> = ({
  navigation,
}) => {
  const { session, isDemoPreview, loginNotice, clearLoginNotice, signOut } =
    useAuth();
  const { activeAccount } = useBankAccounts();
  const { language, toggleLanguage, t } = useLanguage();

  const displayName = session?.fullName || t.home.guestName;
  const isBusinessActive = activeAccount?.accountType === 'current';

  const tiles: DashboardTile[] = [
    {
      title: t.home.sendMoneyTitle,
      subtitle: t.home.sendMoneySubtitle,
      route: 'SendMoney',
      icon: 'send-outline',
      accent: COLORS.secondary,
      bgTint: COLORS.secondaryLight,
    },
    {
      title: t.home.checkBalanceTitle,
      subtitle: t.home.checkBalanceSubtitle,
      route: 'Balance',
      icon: 'wallet-outline',
      accent: COLORS.primary,
      bgTint: COLORS.primaryLight,
    },
    {
      title: t.home.historyTitle,
      subtitle: t.home.historySubtitle,
      route: 'TransactionHistory',
      icon: 'receipt-outline',
      accent: COLORS.primary,
      bgTint: COLORS.primaryLight,
    },
    ...(isBusinessActive
      ? [
          {
            title: t.home.businessSummaryTitle,
            subtitle: t.home.businessSummarySubtitle,
            route: 'BusinessSummary' as const,
            icon: 'storefront-outline' as const,
            accent: COLORS.secondaryDark,
            bgTint: COLORS.secondaryLight,
          },
        ]
      : []),
    {
      title: t.home.helpTitle,
      subtitle: t.home.helpSubtitle,
      route: 'Help',
      icon: 'chatbubbles-outline',
      accent: COLORS.secondary,
      bgTint: COLORS.secondaryLight,
    },
    {
      title: t.home.guidanceTitle,
      subtitle: t.home.guidanceSubtitle,
      route: 'Tutorial',
      icon: 'school-outline',
      accent: COLORS.primary,
      bgTint: COLORS.primaryLight,
    },
    {
      title: t.home.manageAccountsTitle,
      subtitle: t.home.manageAccountsSubtitle,
      route: 'ManageAccounts',
      icon: 'card-outline',
      accent: COLORS.secondaryDark,
      bgTint: COLORS.secondaryLight,
    },
  ];

  return (
    <ScreenContainer>
      <View style={styles.topBar}>
        <View style={styles.brandBadge}>
          <Ionicons name="mic" size={20} color={COLORS.primary} />
          <Text style={styles.brandName}>{t.common.appName}</Text>
        </View>

        <View style={styles.topRightControls}>
          <TouchableOpacity
            onPress={() => void toggleLanguage()}
            accessibilityRole="button"
            accessibilityLabel={`${t.welcome.selectLanguage}: ${
              language === 'en' ? t.common.telugu : t.common.english
            }`}
            style={styles.langSwitchBtn}
          >
            <Ionicons name="language-outline" size={18} color={COLORS.primary} />
            <Text style={styles.langSwitchText}>
              {language === 'en' ? t.common.telugu : t.common.english}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => navigation.navigate('Profile')}
            accessibilityRole="button"
            accessibilityLabel={t.navigation.profile}
            style={styles.profileIconBtn}
          >
            <Ionicons
              name="person-circle-outline"
              size={30}
              color={COLORS.primaryDark}
            />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.welcomeCard}>
        <Text style={styles.welcomeLabel}>{t.home.welcomePrefix}</Text>
        <Text style={styles.userName}>{displayName}</Text>
        <TouchableOpacity
          onPress={() => navigation.navigate('ManageAccounts')}
          accessibilityRole="button"
          style={styles.activeAccountPill}
        >
          {activeAccount ? (
            <BankLogo
              bankId={activeAccount.bankId}
              bankName={activeAccount.bankName || activeAccount.displayName}
              size={28}
            />
          ) : (
            <Ionicons
              name="card-outline"
              size={18}
              color={COLORS.textOnPrimary}
            />
          )}
          <View style={styles.activeAccountInfo}>
            <Text style={styles.activeAccountText}>
              {activeAccount
                ? `${t.home.activeAccountPrefix}: ${
                    activeAccount.bankName || activeAccount.displayName
                  } (${
                    isBusinessActive ? t.common.business : t.common.personal
                  } • ${activeAccount.maskedAccountNumber})`
                : t.home.noAccountSelected}
            </Text>
            {activeAccount ? (
              <Text style={styles.activeAccountSub}>
                {t.home.tapToSwitchAccount}
              </Text>
            ) : null}
          </View>
        </TouchableOpacity>
        {activeAccount && activeAccount.balance !== undefined ? (
          <View style={styles.balanceBanner}>
            <Text style={styles.balanceBannerLabel}>
              {t.home.availableBalanceLabel}
            </Text>
            <Text style={styles.balanceBannerValue}>
              {formatCurrencyINR(activeAccount.balance)}
            </Text>
          </View>
        ) : null}
      </View>

      {loginNotice ? (
        <TouchableOpacity
          activeOpacity={0.9}
          onPress={clearLoginNotice}
          accessibilityRole="button"
          accessibilityLabel={loginNotice}
        >
          <ErrorMessage variant="success" message={loginNotice} />
        </TouchableOpacity>
      ) : null}

      {isDemoPreview ? (
        <ErrorMessage variant="warning" message={t.common.demoModeBanner} />
      ) : null}

      <View style={styles.voiceRow}>
        <VoiceActionButton
          mode="speak"
          label={t.common.listenInstructions}
          textToSpeak={t.home.homeVoiceSummary}
          style={styles.voiceFlex}
        />
        <VoiceActionButton
          mode="listen"
          label={t.home.voiceGuideButton}
          onPress={() => navigation.navigate('VoiceAssistant')}
          style={styles.voiceFlex}
        />
      </View>

      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => navigation.navigate('ScanQR')}
        accessibilityRole="button"
        accessibilityLabel={t.home.scanQrTitle}
        style={styles.scanQrHero}
      >
        <View style={styles.scanQrIconBox}>
          <Ionicons
            name="qr-code-outline"
            size={44}
            color={COLORS.textOnPrimary}
          />
        </View>
        <View style={styles.scanQrText}>
          <Text style={styles.scanQrTitle}>{t.home.scanQrTitle}</Text>
          <Text style={styles.scanQrSubtitle}>{t.home.scanQrSubtitle}</Text>
        </View>
        <Ionicons
          name="chevron-forward"
          size={28}
          color={COLORS.textOnPrimary}
        />
      </TouchableOpacity>

      <View style={styles.grid}>
        {tiles.map((item) => (
          <TouchableOpacity
            key={item.route}
            activeOpacity={0.85}
            onPress={() => navigation.navigate(item.route)}
            accessibilityRole="button"
            accessibilityLabel={item.title}
            style={styles.actionCard}
          >
            <View style={[styles.iconCircle, { backgroundColor: item.bgTint }]}>
              <Ionicons name={item.icon} size={28} color={item.accent} />
            </View>
            <Text style={styles.cardTitle}>{item.title}</Text>
            <Text style={styles.cardSubtitle}>{item.subtitle}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.logoutSection}>
        <PrimaryButton
          title={t.common.logout}
          iconName="log-out-outline"
          onPress={() => void signOut()}
          variant="outline"
        />
      </View>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  brandBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  brandName: {
    ...TYPOGRAPHY.heading,
    color: COLORS.primary,
  },
  topRightControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  langSwitchBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 44,
    paddingHorizontal: SPACING.sm,
    borderRadius: RADII.full,
    backgroundColor: COLORS.primaryLight,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
  },
  langSwitchText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.primaryDark,
  },
  profileIconBtn: {
    minWidth: 44,
    minHeight: 44,
    borderRadius: RADII.full,
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  welcomeCard: {
    backgroundColor: COLORS.primary,
    borderRadius: RADII.lg,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
  },
  welcomeLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.primaryLight,
  },
  userName: {
    ...TYPOGRAPHY.title,
    color: COLORS.textOnPrimary,
  },
  activeAccountPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: SPACING.sm,
    backgroundColor: COLORS.primaryDark,
    borderRadius: RADII.md,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    alignSelf: 'stretch',
  },
  activeAccountInfo: {
    flex: 1,
  },
  activeAccountText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textOnPrimary,
    fontWeight: '600',
  },
  activeAccountSub: {
    fontSize: 11,
    color: COLORS.primaryLight,
    marginTop: 1,
  },
  balanceBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: SPACING.sm,
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.2)',
  },
  balanceBannerLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.primaryLight,
    fontWeight: '600',
  },
  balanceBannerValue: {
    ...TYPOGRAPHY.heading,
    fontSize: 20,
    color: COLORS.textOnPrimary,
  },
  voiceRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  voiceFlex: {
    flex: 1,
  },
  scanQrHero: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.secondary,
    borderRadius: RADII.lg,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    minHeight: 108,
  },
  scanQrIconBox: {
    width: 64,
    height: 64,
    borderRadius: RADII.md,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  scanQrText: {
    flex: 1,
    paddingRight: SPACING.xs,
  },
  scanQrTitle: {
    ...TYPOGRAPHY.heading,
    color: COLORS.textOnPrimary,
  },
  scanQrSubtitle: {
    ...TYPOGRAPHY.body,
    fontSize: 15,
    color: COLORS.secondaryLight,
    marginTop: 2,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  actionCard: {
    width: '48%',
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    minHeight: 138,
    justifyContent: 'center',
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: RADII.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.sm,
  },
  cardTitle: {
    ...TYPOGRAPHY.subheading,
    fontSize: 16,
    color: COLORS.textPrimary,
  },
  cardSubtitle: {
    ...TYPOGRAPHY.caption,
    fontSize: 13,
    marginTop: 2,
  },
  logoutSection: {
    marginTop: SPACING.xs,
    marginBottom: SPACING.lg,
  },
});
