import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import {
  getMonthKey,
  getTransactionsForMonth,
  roundMoney,
  shiftMonthKey,
  sumTransactionsForMonth,
} from '../storage';
import { useTheme } from '../theme';

const MONTHS = {
  ar: [
    'يناير',
    'فبراير',
    'مارس',
    'أبريل',
    'مايو',
    'يونيو',
    'يوليو',
    'أغسطس',
    'سبتمبر',
    'أكتوبر',
    'نوفمبر',
    'ديسمبر',
  ],
  en: [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ],
};

const COPY = {
  ar: {
    heading: 'سجل المعاملات',
    prevMonth: 'الشهر السابق',
    prevMonthHint: 'يعرض معاملات الشهر السابق',
    nextMonth: 'الشهر التالي',
    nextMonthHint: 'يعرض معاملات الشهر التالي',
    nextMonthDisabledHint: 'غير متاح لأنك تعرض الشهر الحالي بالفعل',
    monthTotal: (sum) => `إجمالي الشهر: ${sum} جنيه`,
    noPrevData: 'مفيش بيانات للشهر اللي فات',
    compareLess: (prev, absDiff) => `الشهر اللي فات: ${prev} جنيه، صرفت أقل بـ ${absDiff} جنيه`,
    compareMore: (prev, diff) => `الشهر اللي فات: ${prev} جنيه، صرفت أكتر بـ ${diff} جنيه`,
    compareSame: (prev) => `الشهر اللي فات: ${prev} جنيه، الفرق: 0 جنيه`,
    amount: (value) => `${value} جنيه`,
    empty: 'مفيش معاملات الشهر ده',
    back: 'رجوع',
    backHint: 'يرجع للشاشة الرئيسية',
    separator: '، ',
  },
  en: {
    heading: 'Transaction history',
    prevMonth: 'Previous month',
    prevMonthHint: 'Shows transactions for the previous month',
    nextMonth: 'Next month',
    nextMonthHint: 'Shows transactions for the next month',
    nextMonthDisabledHint: 'Unavailable because you are already viewing the current month',
    monthTotal: (sum) => `This month total: ${sum} EGP`,
    noPrevData: 'No data for last month',
    compareLess: (prev, absDiff) => `Last month: ${prev} EGP, you spent ${absDiff} EGP less`,
    compareMore: (prev, diff) => `Last month: ${prev} EGP, you spent ${diff} EGP more`,
    compareSame: (prev) => `Last month: ${prev} EGP, difference: 0 EGP`,
    amount: (value) => `${value} EGP`,
    empty: 'No transactions this month',
    back: 'Back',
    backHint: 'Returns to the main screen',
    separator: ', ',
  },
};

export function formatMonthLabel(monthKey, language) {
  const [yearStr, monthStr] = monthKey.split('-');
  const monthIndex = Number(monthStr) - 1;
  const isRtl = language === 'ar';
  const monthName = MONTHS[isRtl ? 'ar' : 'en'][monthIndex] || monthStr;
  return `${monthName} ${yearStr}`;
}

export function formatTransactionDate(timestamp, language) {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) {
    return '';
  }

  const isRtl = language === 'ar';
  const day = date.getDate();
  const monthName = MONTHS[isRtl ? 'ar' : 'en'][date.getMonth()];
  const hours24 = date.getHours();
  const hours12 = hours24 % 12 || 12;
  const minutes = String(date.getMinutes()).padStart(2, '0');

  if (isRtl) {
    const period = hours24 < 12 ? 'صباحاً' : 'مساءً';
    return `${day} ${monthName} الساعة ${hours12}:${minutes} ${period}`;
  }

  const period = hours24 < 12 ? 'AM' : 'PM';
  return `${day} ${monthName} at ${hours12}:${minutes} ${period}`;
}

export function buildRowAccessibilityLabel(transaction, language) {
  const isRtl = language === 'ar';
  const t = COPY[isRtl ? 'ar' : 'en'];
  const amountText = t.amount(roundMoney(transaction.amount));
  const noteText = typeof transaction.note === 'string' ? transaction.note.trim() : '';
  const dateText = formatTransactionDate(transaction.timestamp, language);

  const parts = [amountText];
  if (noteText) {
    parts.push(noteText);
  }
  if (dateText) {
    parts.push(dateText);
  }
  return parts.join(t.separator);
}

export function buildComparisonText(selectedTotal, prevTotal, hasPrevData, language) {
  const t = COPY[language === 'ar' ? 'ar' : 'en'];
  if (!hasPrevData) {
    return t.noPrevData;
  }
  const diff = roundMoney(selectedTotal - prevTotal);
  if (diff < 0) {
    return t.compareLess(roundMoney(prevTotal), roundMoney(Math.abs(diff)));
  }
  if (diff > 0) {
    return t.compareMore(roundMoney(prevTotal), diff);
  }
  return t.compareSame(roundMoney(prevTotal));
}

export default function HistoryScreen({ navigation, language, transactions, onBack }) {
  const { colors } = useTheme();
  const headingRef = useRef(null);
  const currentMonthKey = getMonthKey();
  const [selectedMonthKey, setSelectedMonthKey] = useState(currentMonthKey);

  const isRtl = language === 'ar';
  const t = COPY[isRtl ? 'ar' : 'en'];
  const directionalText = isRtl ? styles.textRtl : styles.textLtr;
  const isCurrentMonth = selectedMonthKey >= currentMonthKey;

  const monthTransactions = getTransactionsForMonth(transactions, selectedMonthKey);
  const monthlyTotal = sumTransactionsForMonth(transactions, selectedMonthKey);

  const prevMonthKey = shiftMonthKey(selectedMonthKey, -1);
  const prevMonthTransactions = getTransactionsForMonth(transactions, prevMonthKey);
  const prevMonthTotal = sumTransactionsForMonth(transactions, prevMonthKey);

  const monthLabel = formatMonthLabel(selectedMonthKey, language);
  const totalText = t.monthTotal(monthlyTotal);
  const comparisonText = buildComparisonText(
    monthlyTotal,
    prevMonthTotal,
    prevMonthTransactions.length > 0,
    language
  );

  useEffect(() => {
    let focusTimer = null;
    let handledByTransition = false;

    const scheduleFocus = (delayMs) => {
      if (focusTimer) {
        clearTimeout(focusTimer);
      }
      focusTimer = setTimeout(() => {
        if (headingRef.current) {
          AccessibilityInfo.sendAccessibilityEvent(headingRef.current, 'focus');
        }
      }, delayMs);
    };

    const unsubscribe = navigation?.addListener?.('transitionEnd', (event) => {
      if (!event?.data?.closing) {
        handledByTransition = true;
        scheduleFocus(100);
      }
    });

    const fallbackTimer = setTimeout(() => {
      if (!handledByTransition) {
        scheduleFocus(0);
      }
    }, 450);

    return () => {
      if (unsubscribe) {
        unsubscribe();
      }
      clearTimeout(fallbackTimer);
      if (focusTimer) {
        clearTimeout(focusTimer);
      }
    };
  }, [navigation]);

  const handlePreviousMonth = () => {
    const targetMonth = shiftMonthKey(selectedMonthKey, -1);
    setSelectedMonthKey(targetMonth);
    AccessibilityInfo.announceForAccessibility(formatMonthLabel(targetMonth, language));
  };

  const handleNextMonth = () => {
    if (isCurrentMonth) {
      return;
    }
    const targetMonth = shiftMonthKey(selectedMonthKey, 1);
    const clampedMonth = targetMonth > currentMonthKey ? currentMonthKey : targetMonth;
    setSelectedMonthKey(clampedMonth);
    AccessibilityInfo.announceForAccessibility(formatMonthLabel(clampedMonth, language));
  };

  const renderTransaction = ({ item }) => {
    const amountText = t.amount(roundMoney(item.amount));
    const noteText = typeof item.note === 'string' ? item.note.trim() : '';
    const dateText = formatTransactionDate(item.timestamp, language);
    const rowLabel = buildRowAccessibilityLabel(item, language);

    return (
      <View
        accessible={true}
        accessibilityRole="text"
        accessibilityLabel={rowLabel}
        accessibilityLanguage={language}
        style={[
          styles.row,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
          },
        ]}
      >
        <Text
          accessibilityElementsHidden={true}
          importantForAccessibility="no-hide-descendants"
          style={[styles.rowAmount, directionalText, { color: colors.textPrimary }]}
        >
          {amountText}
        </Text>
        {noteText ? (
          <Text
            accessibilityElementsHidden={true}
            importantForAccessibility="no-hide-descendants"
            style={[styles.rowNote, directionalText, { color: colors.textPrimary }]}
          >
            {noteText}
          </Text>
        ) : null}
        <Text
          accessibilityElementsHidden={true}
          importantForAccessibility="no-hide-descendants"
          style={[styles.rowDate, directionalText, { color: colors.textSecondary }]}
        >
          {dateText}
        </Text>
      </View>
    );
  };

  return (
    <View
      style={[styles.container, { backgroundColor: colors.background }]}
      collapsable={false}
      onAccessibilityEscape={onBack}
    >
      <View style={styles.header}>
        <View style={[styles.topBar, isRtl ? styles.rowReverse : styles.rowNormal]}>
          <Pressable
            onPress={onBack}
            accessibilityRole="button"
            accessibilityLabel={t.back}
            accessibilityHint={t.backHint}
            accessibilityLanguage={language}
            style={({ pressed }) => [
              styles.backButton,
              {
                backgroundColor: pressed ? colors.secondaryPressed : colors.secondaryBackground,
                borderColor: colors.primary,
              },
            ]}
          >
            <Text
              accessibilityElementsHidden={true}
              importantForAccessibility="no-hide-descendants"
              style={[
                styles.backButtonText,
                { color: colors.secondaryText },
                isRtl ? styles.dirRtl : styles.dirLtr,
              ]}
            >
              {t.back}
            </Text>
          </Pressable>
        </View>

        <Text
          ref={headingRef}
          style={[styles.heading, directionalText, { color: colors.textPrimary }]}
          accessibilityRole="header"
          accessibilityLanguage={language}
        >
          {t.heading}
        </Text>

        <View style={[styles.monthNavRow, isRtl ? styles.rowReverse : styles.rowNormal]}>
          <Pressable
            onPress={handlePreviousMonth}
            accessibilityRole="button"
            accessibilityLabel={t.prevMonth}
            accessibilityHint={t.prevMonthHint}
            accessibilityLanguage={language}
            style={({ pressed }) => [
              styles.navButton,
              {
                backgroundColor: pressed ? colors.secondaryPressed : colors.secondaryBackground,
                borderColor: colors.primary,
              },
            ]}
          >
            <Text
              accessibilityElementsHidden={true}
              importantForAccessibility="no-hide-descendants"
              style={[
                styles.navButtonText,
                { color: colors.secondaryText },
                isRtl ? styles.dirRtl : styles.dirLtr,
              ]}
            >
              {t.prevMonth}
            </Text>
          </Pressable>

          <Text
            style={[
              styles.monthLabel,
              { color: colors.textPrimary },
              isRtl ? styles.dirRtl : styles.dirLtr,
            ]}
            accessibilityRole="text"
            accessibilityLabel={monthLabel}
            accessibilityLanguage={language}
          >
            {monthLabel}
          </Text>

          <Pressable
            onPress={handleNextMonth}
            disabled={isCurrentMonth}
            accessibilityRole="button"
            accessibilityState={{ disabled: isCurrentMonth }}
            accessibilityLabel={t.nextMonth}
            accessibilityHint={isCurrentMonth ? t.nextMonthDisabledHint : t.nextMonthHint}
            accessibilityLanguage={language}
            style={({ pressed }) => [
              styles.navButton,
              isCurrentMonth
                ? {
                    backgroundColor: colors.disabledBackground,
                    borderColor: colors.disabledBorder,
                  }
                : {
                    backgroundColor: pressed ? colors.secondaryPressed : colors.secondaryBackground,
                    borderColor: colors.primary,
                  },
            ]}
          >
            <Text
              accessibilityElementsHidden={true}
              importantForAccessibility="no-hide-descendants"
              style={[
                styles.navButtonText,
                { color: isCurrentMonth ? colors.disabledText : colors.secondaryText },
                isRtl ? styles.dirRtl : styles.dirLtr,
              ]}
            >
              {t.nextMonth}
            </Text>
          </Pressable>
        </View>

        <View
          accessible={true}
          accessibilityRole="text"
          accessibilityLabel={totalText}
          accessibilityLanguage={language}
          style={[
            styles.totalBox,
            {
              backgroundColor: colors.accentSurface,
              borderColor: colors.primary,
            },
          ]}
        >
          <Text
            accessibilityElementsHidden={true}
            importantForAccessibility="no-hide-descendants"
            style={[styles.totalText, directionalText, { color: colors.textPrimary }]}
          >
            {totalText}
          </Text>
        </View>

        <View
          accessible={true}
          accessibilityRole="text"
          accessibilityLabel={comparisonText}
          accessibilityLanguage={language}
          style={[
            styles.comparisonBox,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <Text
            accessibilityElementsHidden={true}
            importantForAccessibility="no-hide-descendants"
            style={[styles.comparisonText, directionalText, { color: colors.textSecondary }]}
          >
            {comparisonText}
          </Text>
        </View>
      </View>

      <FlatList
        data={monthTransactions}
        renderItem={renderTransaction}
        keyExtractor={(item, index) =>
          item.id ? String(item.id) : `${item.timestamp}-${index}`
        }
        style={styles.list}
        contentContainerStyle={
          monthTransactions.length === 0 ? styles.emptyContainer : styles.listContent
        }
        ListEmptyComponent={
          <Text
            accessibilityRole="text"
            accessibilityLanguage={language}
            style={[styles.emptyText, directionalText, { color: colors.textSecondary }]}
          >
            {t.empty}
          </Text>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 72,
    paddingBottom: 48,
    paddingHorizontal: 24,
  },
  header: {
    width: '100%',
    gap: 10,
    paddingBottom: 14,
  },
  topBar: {
    width: '100%',
    alignItems: 'center',
  },
  backButton: {
    minHeight: 48,
    minWidth: 48,
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backButtonText: {
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  heading: {
    fontSize: 30,
    fontWeight: '700',
  },
  textRtl: {
    writingDirection: 'rtl',
    textAlign: 'right',
  },
  textLtr: {
    writingDirection: 'ltr',
    textAlign: 'left',
  },
  dirRtl: {
    writingDirection: 'rtl',
  },
  dirLtr: {
    writingDirection: 'ltr',
  },
  monthNavRow: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  rowReverse: {
    flexDirection: 'row-reverse',
  },
  rowNormal: {
    flexDirection: 'row',
  },
  navButton: {
    minHeight: 48,
    minWidth: 48,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 1,
  },
  navButtonText: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  monthLabel: {
    flex: 1,
    fontSize: 17,
    fontWeight: '700',
    textAlign: 'center',
  },
  totalBox: {
    width: '100%',
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  totalText: {
    fontSize: 17,
    fontWeight: '700',
  },
  comparisonBox: {
    width: '100%',
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  comparisonText: {
    fontSize: 15,
    fontWeight: '500',
    lineHeight: 22,
  },
  list: {
    flex: 1,
    width: '100%',
  },
  listContent: {
    gap: 12,
    paddingBottom: 16,
  },
  emptyContainer: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '500',
    paddingVertical: 24,
  },
  row: {
    width: '100%',
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 4,
  },
  rowAmount: {
    fontSize: 20,
    fontWeight: '700',
  },
  rowNote: {
    fontSize: 16,
    fontWeight: '500',
  },
  rowDate: {
    fontSize: 14,
  },
});
