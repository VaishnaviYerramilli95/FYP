import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { INDIAN_BANKS, IndianBankDefinition } from '../constants/banks';
import { useLanguage } from '../context/LanguageContext';
import { COLORS, RADII, SPACING, TYPOGRAPHY } from '../utils/theme';
import { BankLogo } from './BankLogo';
import { PrimaryButton } from './PrimaryButton';

export interface BankPickerModalProps {
  visible: boolean;
  selectedBankId?: string | null;
  onSelect: (bank: IndianBankDefinition) => void;
  onClose: () => void;
}

export const BankPickerModal: React.FC<BankPickerModalProps> = ({
  visible,
  selectedBankId,
  onSelect,
  onClose,
}) => {
  const { t } = useLanguage();
  const [query, setQuery] = useState('');

  const filteredBanks = useMemo(() => {
    const clean = query.trim().toLowerCase();
    if (!clean) {
      return INDIAN_BANKS;
    }
    return INDIAN_BANKS.filter(
      (bank) =>
        bank.name.toLowerCase().includes(clean) ||
        bank.shortName.toLowerCase().includes(clean) ||
        bank.aliases.some((alias) => alias.includes(clean))
    );
  }, [query]);

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <View style={styles.headerTextBlock}>
            <Text style={styles.title}>{t.accounts.selectBankTitle}</Text>
            <Text style={styles.subtitle}>{t.accounts.selectBankSubtitle}</Text>
          </View>
          <TouchableOpacity
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel={t.common.cancel}
            style={styles.closeBtn}
          >
            <Ionicons name="close" size={24} color={COLORS.textPrimary} />
          </TouchableOpacity>
        </View>

        <View style={styles.searchBox}>
          <Ionicons
            name="search-outline"
            size={20}
            color={COLORS.textSecondary}
            style={styles.searchIcon}
          />
          <TextInput
            style={styles.searchInput}
            placeholder={t.accounts.searchBankPlaceholder}
            placeholderTextColor={COLORS.textSecondary}
            value={query}
            onChangeText={setQuery}
            autoCapitalize="none"
            autoCorrect={false}
          />
          {query ? (
            <TouchableOpacity onPress={() => setQuery('')} accessibilityRole="button">
              <Ionicons name="close-circle" size={20} color={COLORS.textSecondary} />
            </TouchableOpacity>
          ) : null}
        </View>

        <FlatList
          data={filteredBanks}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>{t.accounts.noBanksFound}</Text>
            </View>
          }
          renderItem={({ item }) => {
            const isSelected = selectedBankId === item.id;
            return (
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => {
                  onSelect(item);
                  setQuery('');
                  onClose();
                }}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                style={[styles.bankRow, isSelected ? styles.bankRowSelected : null]}
              >
                <BankLogo bankId={item.id} bankName={item.name} size={46} />
                <View style={styles.bankInfo}>
                  <Text
                    style={[
                      styles.bankName,
                      isSelected ? styles.bankNameSelected : null,
                    ]}
                  >
                    {item.id === 'other' ? t.accounts.otherBanksLabel : item.name}
                  </Text>
                  <Text style={styles.bankAlias}>{item.shortName}</Text>
                </View>
                {isSelected ? (
                  <Ionicons name="checkmark-circle" size={24} color={COLORS.primary} />
                ) : (
                  <Ionicons
                    name="chevron-forward"
                    size={20}
                    color={COLORS.textSecondary}
                  />
                )}
              </TouchableOpacity>
            );
          }}
        />

        <View style={styles.footer}>
          <PrimaryButton
            title={t.common.cancel}
            onPress={onClose}
            variant="outline"
          />
        </View>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.sm,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerTextBlock: {
    flex: 1,
    paddingRight: SPACING.sm,
  },
  title: {
    ...TYPOGRAPHY.heading,
    color: COLORS.primaryDark,
  },
  subtitle: {
    ...TYPOGRAPHY.caption,
  },
  closeBtn: {
    width: 44,
    height: 44,
    borderRadius: RADII.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.background,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    margin: SPACING.md,
    paddingHorizontal: SPACING.md,
    borderRadius: RADII.md,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    minHeight: 50,
  },
  searchIcon: {
    marginRight: SPACING.xs,
  },
  searchInput: {
    flex: 1,
    ...TYPOGRAPHY.body,
    color: COLORS.textPrimary,
    paddingVertical: SPACING.xs,
  },
  listContent: {
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.lg,
  },
  bankRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: RADII.md,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  bankRowSelected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
  },
  bankInfo: {
    flex: 1,
    marginLeft: SPACING.md,
    paddingRight: SPACING.sm,
  },
  bankName: {
    ...TYPOGRAPHY.subheading,
    fontSize: 16,
    color: COLORS.textPrimary,
  },
  bankNameSelected: {
    color: COLORS.primaryDark,
  },
  bankAlias: {
    ...TYPOGRAPHY.caption,
  },
  emptyBox: {
    padding: SPACING.xl,
    alignItems: 'center',
  },
  emptyText: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
  },
  footer: {
    padding: SPACING.md,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
});
