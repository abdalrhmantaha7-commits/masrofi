import { useEffect, useRef } from 'react';
import { AccessibilityInfo, Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { roundMoney } from '../storage';

const COPY = {
  ar: {
    title: 'مصروفي',
    setBudget: 'إعداد ميزانية',
    setBudgetHint: 'يفتح شاشة إعداد الميزانية الشهرية',
    recordTransaction: 'تسجيل معاملة',
    recordTransactionHint: 'يفتح شاشة تسجيل معاملة جديدة',
    history: 'سجل المعاملات',
    historyHint: 'يعرض معاملات هذا الشهر وإجمالي المصروفات',
    resetButton: 'إعادة تعيين البيانات',
    resetHint: 'يمسح جميع البيانات المحفوظة ويعيد التطبيق من شاشة الترحيب',
    resetTitle: 'إعادة تعيين البيانات؟',
    resetMessage: 'هيتم مسح الميزانية وكل المعاملات، وهترجع من الأول.',
    resetCancel: 'إلغاء',
    resetConfirm: 'مسح',
    budgetLine: (budget) => `الميزانية: ${budget} جنيه`,
    remainingLine: (remaining) => `الباقي: ${remaining} جنيه`,
    overBudgetLine: (over) => `تجاوزت الميزانية بـ ${over} جنيه`,
    budgetAlertLine: (pct) => `استهلكت ${pct}% من الميزانية`,
    noBudget: 'لسه مفيش ميزانية محددة الشهر ده',
    lastTransaction: (tx) =>
      tx.note
        ? `آخر معاملة: ${roundMoney(tx.amount)} جنيه - ${tx.note}`
        : `آخر معاملة: ${roundMoney(tx.amount)} جنيه`,
  },
  en: {
    title: 'Masrofi',
    setBudget: 'Set budget',
    setBudgetHint: 'Opens the monthly budget setup screen',
    recordTransaction: 'Record transaction',
    recordTransactionHint: 'Opens the screen to record a new transaction',
    history: 'Transaction history',
    historyHint: "Shows this month's transactions and total spending",
    resetButton: 'Reset app data',
    resetHint: 'Deletes all saved data and restarts from the welcome screen',
    resetTitle: 'Reset app data?',
    resetMessage: 'The budget and all transactions will be deleted and the app will start from the beginning.',
    resetCancel: 'Cancel',
    resetConfirm: 'Delete',
    budgetLine: (budget) => `Budget: ${budget} EGP`,
    remainingLine: (remaining) => `Left: ${remaining} EGP`,
    overBudgetLine: (over) => `Over budget by ${over} EGP`,
    budgetAlertLine: (pct) => `You have used ${pct}% of the budget`,
    noBudget: 'No budget set for this month',
    lastTransaction: (tx) =>
      tx.note
        ? `Last transaction: ${roundMoney(tx.amount)} EGP - ${tx.note}`
        : `Last transaction: ${roundMoney(tx.amount)} EGP`,
  },
};

export default function MainScreen({
  language,
  monthlyBudget,
  monthlySpent,
  lastTransaction,
  onOpenBudget,
  onOpenRecord,
  onOpenHistory,
  onResetAppData,
}) {
  const headingRef = useRef(null);
  const isRtl = language === 'ar';
  const t = COPY[isRtl ? 'ar' : 'en'];

  useEffect(() => {
    const timer = setTimeout(() => {
      if (headingRef.current) {
        AccessibilityInfo.sendAccessibilityEvent(headingRef.current, 'focus');
      }
    }, 150);
    return () => clearTimeout(timer);
  }, []);

  const hasBudget =
    typeof monthlyBudget === 'number' && Number.isFinite(monthlyBudget) && monthlyBudget > 0;
  const remaining = hasBudget ? roundMoney(monthlyBudget - monthlySpent) : null;
  const isOverBudget = hasBudget && remaining < 0;
  const overAmount = isOverBudget ? roundMoney(Math.abs(remaining)) : 0;

  const spentCents = hasBudget ? Math.round(monthlySpent * 100) : 0;
  const budgetCents = hasBudget ? Math.round(monthlyBudget * 100) : 0;
  const isAt80Under100 =
    hasBudget && spentCents * 100 >= budgetCents * 80 && spentCents < budgetCents;
  const usedPct = isAt80Under100
    ? Math.min(99, Math.max(80, Math.round((monthlySpent / monthlyBudget) * 100)))
    : null;
  const budgetAlertText = isAt80Under100 ? t.budgetAlertLine(usedPct) : null;

  const summaryLines = [];
  if (hasBudget) {
    summaryLines.push(t.budgetLine(roundMoney(monthlyBudget)));
    summaryLines.push(
      isOverBudget ? t.overBudgetLine(overAmount) : t.remainingLine(remaining)
    );
  } else {
    summaryLines.push(t.noBudget);
  }
  if (lastTransaction) {
    summaryLines.push(t.lastTransaction(lastTransaction));
  }

  const summaryLabel = summaryLines.join('. ');
  const directionalText = isRtl ? styles.textRtl : styles.textLtr;

  const handleResetPress = () => {
    if (!__DEV__ || !onResetAppData) {
      return;
    }
    Alert.alert(t.resetTitle, t.resetMessage, [
      { text: t.resetCancel, style: 'cancel' },
      { text: t.resetConfirm, style: 'destructive', onPress: onResetAppData },
    ]);
  };

  return (
    <ScrollView
      style={styles.flex}
      contentContainerStyle={styles.container}
    >
      <View style={styles.header}>
        <Text
          ref={headingRef}
          style={[styles.title, directionalText]}
          accessibilityRole="header"
          accessibilityLanguage={language}
        >
          {t.title}
        </Text>

        <View
          accessible={true}
          accessibilityRole="text"
          accessibilityLabel={summaryLabel}
          accessibilityLanguage={language}
          accessibilityLiveRegion="polite"
          style={[styles.summaryBox, isOverBudget && styles.summaryBoxOver]}
        >
          {summaryLines.map((line, index) => (
            <Text
              key={index}
              style={[
                styles.summaryText,
                directionalText,
                isOverBudget && index === 1 && styles.overBudgetText,
              ]}
            >
              {line}
            </Text>
          ))}
        </View>

        {budgetAlertText ? (
          <View
            accessible={true}
            accessibilityRole="text"
            accessibilityLabel={budgetAlertText}
            accessibilityLanguage={language}
            accessibilityLiveRegion="polite"
            style={styles.alertBox}
          >
            <Text style={[styles.alertText, directionalText]}>
              {budgetAlertText}
            </Text>
          </View>
        ) : null}
      </View>

      <View style={styles.actions}>
        <Pressable
          onPress={onOpenBudget}
          accessibilityRole="button"
          accessibilityLabel={t.setBudget}
          accessibilityHint={t.setBudgetHint}
          accessibilityLanguage={language}
          style={({ pressed }) => [
            styles.button,
            styles.secondaryButton,
            pressed && styles.secondaryButtonPressed,
          ]}
        >
          <Text style={[styles.secondaryButtonText, isRtl ? styles.dirRtl : styles.dirLtr]}>
            {t.setBudget}
          </Text>
        </Pressable>

        <Pressable
          onPress={onOpenRecord}
          accessibilityRole="button"
          accessibilityLabel={t.recordTransaction}
          accessibilityHint={t.recordTransactionHint}
          accessibilityLanguage={language}
          style={({ pressed }) => [
            styles.button,
            styles.primaryButton,
            pressed && styles.primaryButtonPressed,
          ]}
        >
          <Text style={[styles.primaryButtonText, isRtl ? styles.dirRtl : styles.dirLtr]}>
            {t.recordTransaction}
          </Text>
        </Pressable>

        <Pressable
          onPress={onOpenHistory}
          accessibilityRole="button"
          accessibilityLabel={t.history}
          accessibilityHint={t.historyHint}
          accessibilityLanguage={language}
          style={({ pressed }) => [
            styles.button,
            styles.secondaryButton,
            pressed && styles.secondaryButtonPressed,
          ]}
        >
          <Text style={[styles.secondaryButtonText, isRtl ? styles.dirRtl : styles.dirLtr]}>
            {t.history}
          </Text>
        </Pressable>
      </View>

      <View style={styles.footer}>
        <Text
          style={styles.footerText}
          accessibilityRole="text"
          accessibilityLanguage="en"
        >
          Abdelrahman Taha
        </Text>

        {__DEV__ ? (
          <Pressable
            onPress={handleResetPress}
            accessibilityRole="button"
            accessibilityLabel={t.resetButton}
            accessibilityHint={t.resetHint}
            accessibilityLanguage={language}
            style={({ pressed }) => [
              styles.devResetButton,
              pressed && styles.devResetButtonPressed,
            ]}
          >
            <Text style={[styles.devResetText, isRtl ? styles.dirRtl : styles.dirLtr]}>
              {t.resetButton}
            </Text>
          </Pressable>
        ) : null}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  container: {
    flexGrow: 1,
    paddingTop: 72,
    paddingBottom: 48,
    paddingHorizontal: 24,
    justifyContent: 'space-between',
    gap: 24,
  },
  header: {
    width: '100%',
    gap: 16,
  },
  title: {
    fontSize: 34,
    fontWeight: '700',
    color: '#111827',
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
  summaryBox: {
    width: '100%',
    backgroundColor: '#EEF5FC',
    borderWidth: 1,
    borderColor: '#0F4C81',
    borderRadius: 10,
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 6,
  },
  summaryBoxOver: {
    backgroundColor: '#FEF2F2',
    borderColor: '#991B1B',
  },
  summaryText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    lineHeight: 24,
  },
  overBudgetText: {
    color: '#991B1B',
    fontWeight: '700',
  },
  alertBox: {
    width: '100%',
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#92400E',
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  alertText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#92400E',
  },
  actions: {
    width: '100%',
    gap: 14,
  },
  button: {
    width: '100%',
    minHeight: 48,
    minWidth: 48,
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButton: {
    backgroundColor: '#0F4C81',
  },
  primaryButtonPressed: {
    backgroundColor: '#0A355C',
  },
  primaryButtonText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  secondaryButton: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#0F4C81',
  },
  secondaryButtonPressed: {
    backgroundColor: '#E6F0FA',
  },
  secondaryButtonText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#0F4C81',
    textAlign: 'center',
  },
  footer: {
    width: '100%',
    paddingTop: 12,
    gap: 12,
  },
  footerText: {
    fontSize: 14,
    color: '#374151',
    writingDirection: 'ltr',
    textAlign: 'center',
  },
  devResetButton: {
    width: '100%',
    minHeight: 48,
    minWidth: 48,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#374151',
    alignItems: 'center',
    justifyContent: 'center',
  },
  devResetButtonPressed: {
    backgroundColor: '#F3F4F6',
  },
  devResetText: {
    fontSize: 15,
    fontWeight: '500',
    color: '#374151',
    textAlign: 'center',
  },
});
