import { useEffect, useRef } from 'react';
import { AccessibilityInfo, Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { isValidBudget, roundMoney } from '../storage';
import { useTheme } from '../theme';

const COPY = {
  ar: {
    title: 'مصروفي',
    setBudget: 'إعداد ميزانية',
    setBudgetHint: 'يفتح شاشة إعداد الميزانية الشهرية',
    changeBudget: 'تعديل الميزانية',
    changeBudgetHint: 'يفتح شاشة تعديل الميزانية الشهرية',
    recordTransaction: 'تسجيل معاملة',
    recordTransactionHint: 'يفتح شاشة تسجيل معاملة جديدة',
    history: 'سجل المعاملات',
    historyHint: 'يعرض معاملات هذا الشهر وإجمالي المصروفات',
    settings: 'الإعدادات',
    settingsHint: 'بتفتح اللغة والمظهر ومعلومة عن التطبيق',
    resetMonth: 'إعادة تعيين',
    resetMonthHint: 'بيمسح كل معاملات الشهر ده، والميزانية بتفضل زي ما هي، بعد ما تأكد.',
    resetMonthDisabledHint: 'مفيش معاملات مسجلة الشهر ده',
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
    changeBudget: 'Change budget',
    changeBudgetHint: "Opens the screen to change this month's budget",
    recordTransaction: 'Record transaction',
    recordTransactionHint: 'Opens the screen to record a new transaction',
    history: 'Transaction history',
    historyHint: "Shows this month's transactions and total spending",
    settings: 'Settings',
    settingsHint: 'Opens language, appearance and a line about the app',
    resetMonth: 'Reset',
    resetMonthHint:
      'Deletes every transaction recorded this month. The budget stays as it is, after you confirm.',
    resetMonthDisabledHint: 'No transactions recorded this month.',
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
  navigation,
  language,
  monthlyBudget,
  monthlySpent,
  lastTransaction,
  currentMonthTransactionCount = 0,
  isSummaryReady = true,
  focusTarget = 'heading',
  focusRequestId = 0,
  onScreenFocus,
  onOpenBudget,
  onOpenRecord,
  onOpenHistory,
  onOpenSettings,
  onResetMonth,
  onResetAppData,
}) {
  const { colors } = useTheme();
  const headingRef = useRef(null);
  const summaryRef = useRef(null);
  const isFocusedRef = useRef(true);
  const wasBlurredRef = useRef(false);
  const pendingReturnFocusRef = useRef(false);
  const isSummaryReadyRef = useRef(isSummaryReady);
  const onScreenFocusRef = useRef(onScreenFocus);
  isSummaryReadyRef.current = isSummaryReady;
  onScreenFocusRef.current = onScreenFocus;

  const isRtl = language === 'ar';
  const t = COPY[isRtl ? 'ar' : 'en'];

  useEffect(() => {
    if (!isSummaryReady || !isFocusedRef.current || pendingReturnFocusRef.current) {
      return undefined;
    }
    const targetRef = focusTarget === 'summary' ? summaryRef : headingRef;
    const timer = setTimeout(() => {
      if (isFocusedRef.current && targetRef.current) {
        AccessibilityInfo.sendAccessibilityEvent(targetRef.current, 'focus');
      }
    }, 150);
    return () => clearTimeout(timer);
  }, [isSummaryReady, focusTarget, focusRequestId]);

  useEffect(() => {
    if (!navigation?.addListener) {
      return undefined;
    }

    let focusTimer = null;
    let fallbackTimer = null;

    const clearTimers = () => {
      if (focusTimer) {
        clearTimeout(focusTimer);
        focusTimer = null;
      }
      if (fallbackTimer) {
        clearTimeout(fallbackTimer);
        fallbackTimer = null;
      }
    };

    const focusSummary = (delayMs) => {
      clearTimers();
      focusTimer = setTimeout(() => {
        focusTimer = null;
        if (isFocusedRef.current && isSummaryReadyRef.current && summaryRef.current) {
          AccessibilityInfo.sendAccessibilityEvent(summaryRef.current, 'focus');
        }
      }, delayMs);
    };

    const unsubscribeBlur = navigation.addListener('blur', () => {
      isFocusedRef.current = false;
      wasBlurredRef.current = true;
      pendingReturnFocusRef.current = false;
      clearTimers();
    });

    const unsubscribeFocus = navigation.addListener('focus', () => {
      isFocusedRef.current = true;
      if (wasBlurredRef.current) {
        wasBlurredRef.current = false;
        pendingReturnFocusRef.current = true;
        if (onScreenFocusRef.current) {
          onScreenFocusRef.current();
        }
        fallbackTimer = setTimeout(() => {
          if (pendingReturnFocusRef.current) {
            pendingReturnFocusRef.current = false;
            focusSummary(0);
          }
        }, 450);
      }
    });

    const unsubscribeTransitionEnd = navigation.addListener('transitionEnd', (event) => {
      if (!event?.data?.closing && pendingReturnFocusRef.current) {
        pendingReturnFocusRef.current = false;
        focusSummary(100);
      }
    });

    return () => {
      clearTimers();
      unsubscribeBlur();
      unsubscribeFocus();
      unsubscribeTransitionEnd();
    };
  }, [navigation]);

  const hasBudget = isValidBudget(monthlyBudget);
  const hasMonthTransactions = currentMonthTransactionCount > 0;
  const budgetButtonLabel = hasBudget ? t.changeBudget : t.setBudget;
  const budgetButtonHint = hasBudget ? t.changeBudgetHint : t.setBudgetHint;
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
      style={[styles.flex, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.container}
    >
      <View style={styles.header}>
        <Text
          ref={headingRef}
          style={[styles.title, directionalText, { color: colors.textPrimary }]}
          accessibilityRole="header"
          accessibilityLanguage={language}
        >
          {t.title}
        </Text>

        {isSummaryReady ? (
          <View
            ref={summaryRef}
            collapsable={false}
            accessible={true}
            accessibilityRole="text"
            accessibilityLabel={summaryLabel}
            accessibilityLanguage={language}
            accessibilityLiveRegion="polite"
            style={[
              styles.summaryBox,
              {
                backgroundColor: isOverBudget ? colors.dangerSurface : colors.accentSurface,
                borderColor: isOverBudget ? colors.danger : colors.primary,
              },
            ]}
          >
            {summaryLines.map((line, index) => (
              <Text
                key={index}
                accessibilityElementsHidden={true}
                importantForAccessibility="no-hide-descendants"
                style={[
                  styles.summaryText,
                  directionalText,
                  { color: isOverBudget && index === 1 ? colors.danger : colors.textPrimary },
                  isOverBudget && index === 1 && styles.overBudgetText,
                ]}
              >
                {line}
              </Text>
            ))}
          </View>
        ) : null}

        {isSummaryReady && budgetAlertText ? (
          <View
            accessible={true}
            accessibilityRole="text"
            accessibilityLabel={budgetAlertText}
            accessibilityLanguage={language}
            accessibilityLiveRegion="polite"
            style={[
              styles.alertBox,
              {
                backgroundColor: colors.warningSurface,
                borderColor: colors.warning,
              },
            ]}
          >
            <Text
              accessibilityElementsHidden={true}
              importantForAccessibility="no-hide-descendants"
              style={[styles.alertText, directionalText, { color: colors.warning }]}
            >
              {budgetAlertText}
            </Text>
          </View>
        ) : null}
      </View>

      <View style={styles.actions}>
        <Pressable
          onPress={onOpenBudget}
          accessibilityRole="button"
          accessibilityLabel={budgetButtonLabel}
          accessibilityHint={budgetButtonHint}
          accessibilityLanguage={language}
          style={({ pressed }) => [
            styles.button,
            styles.secondaryButton,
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
              styles.secondaryButtonText,
              { color: colors.secondaryText },
              isRtl ? styles.dirRtl : styles.dirLtr,
            ]}
          >
            {budgetButtonLabel}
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
            { backgroundColor: pressed ? colors.primaryPressed : colors.primary },
          ]}
        >
          <Text
            accessibilityElementsHidden={true}
            importantForAccessibility="no-hide-descendants"
            style={[
              styles.primaryButtonText,
              { color: colors.primaryText },
              isRtl ? styles.dirRtl : styles.dirLtr,
            ]}
          >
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
              styles.secondaryButtonText,
              { color: colors.secondaryText },
              isRtl ? styles.dirRtl : styles.dirLtr,
            ]}
          >
            {t.history}
          </Text>
        </Pressable>

        <Pressable
          onPress={onOpenSettings}
          accessibilityRole="button"
          accessibilityLabel={t.settings}
          accessibilityHint={t.settingsHint}
          accessibilityLanguage={language}
          style={({ pressed }) => [
            styles.button,
            styles.secondaryButton,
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
              styles.secondaryButtonText,
              { color: colors.secondaryText },
              isRtl ? styles.dirRtl : styles.dirLtr,
            ]}
          >
            {t.settings}
          </Text>
        </Pressable>

        <Pressable
          onPress={hasMonthTransactions ? onResetMonth : undefined}
          disabled={!hasMonthTransactions}
          accessibilityRole="button"
          accessibilityState={{ disabled: !hasMonthTransactions }}
          accessibilityLabel={t.resetMonth}
          accessibilityHint={
            hasMonthTransactions ? t.resetMonthHint : t.resetMonthDisabledHint
          }
          accessibilityLanguage={language}
          style={({ pressed }) => [
            styles.button,
            styles.secondaryButton,
            hasMonthTransactions
              ? {
                  backgroundColor: pressed ? colors.dangerPressed : colors.secondaryBackground,
                  borderColor: colors.danger,
                }
              : {
                  backgroundColor: colors.disabledBackground,
                  borderColor: colors.disabledBorder,
                },
          ]}
        >
          <Text
            accessibilityElementsHidden={true}
            importantForAccessibility="no-hide-descendants"
            style={[
              styles.resetMonthButtonText,
              { color: hasMonthTransactions ? colors.danger : colors.disabledText },
              isRtl ? styles.dirRtl : styles.dirLtr,
            ]}
          >
            {t.resetMonth}
          </Text>
        </Pressable>
      </View>

      <View style={styles.footer}>
        <Text
          style={[styles.footerText, { color: colors.textSecondary }]}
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
              {
                backgroundColor: pressed ? colors.devButtonPressed : colors.devButtonBackground,
                borderColor: colors.devButtonBorder,
              },
            ]}
          >
            <Text
              accessibilityElementsHidden={true}
              importantForAccessibility="no-hide-descendants"
              style={[
                styles.devResetText,
                { color: colors.devButtonText },
                isRtl ? styles.dirRtl : styles.dirLtr,
              ]}
            >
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
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 6,
  },
  summaryText: {
    fontSize: 16,
    fontWeight: '600',
    lineHeight: 24,
  },
  overBudgetText: {
    fontWeight: '700',
  },
  alertBox: {
    width: '100%',
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  alertText: {
    fontSize: 16,
    fontWeight: '700',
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
  primaryButtonText: {
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
  },
  secondaryButton: {
    borderWidth: 2,
  },
  secondaryButtonText: {
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
  },
  resetMonthButtonText: {
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
  },
  footer: {
    width: '100%',
    paddingTop: 12,
    gap: 12,
  },
  footerText: {
    fontSize: 14,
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
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  devResetText: {
    fontSize: 15,
    fontWeight: '500',
    textAlign: 'center',
  },
});
