import { NavigationContainer, useNavigationContainerRef } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import * as Notifications from 'expo-notifications';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Alert, AppState, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import BudgetScreen from './screens/BudgetScreen';
import HistoryScreen from './screens/HistoryScreen';
import LanguageScreen from './screens/LanguageScreen';
import MainScreen from './screens/MainScreen';
import RecordTransactionScreen from './screens/RecordTransactionScreen';
import SettingsScreen from './screens/SettingsScreen';
import WelcomeScreen from './screens/WelcomeScreen';
import {
  clearAllAppData,
  ensureCurrentMonthBudget,
  formatTransactionCount,
  getMonthKey,
  getTransactionsForMonth,
  isValidBudget,
  loadAppState,
  removeTransactionsForMonth,
  roundMoney,
  saveBudgetAlerts,
  saveBudgets,
  saveLanguage,
  saveOnboardingChoice,
  saveThemePreference,
  saveTransactions,
  sumTransactionsForMonth,
} from './storage';
import { ThemeProvider, useTheme } from './theme';

const Stack = createNativeStackNavigator();

try {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
} catch {
  // Ignore if notification handler cannot be set in this runtime.
}

const BUDGET_ALERT_COPY = {
  ar: {
    title: 'ميزانية الشهر',
    body: (remaining) => `وصلت 80% من ميزانية الشهر. فاضل ${remaining} جنيه.`,
  },
  en: {
    title: 'Monthly budget',
    body: (remaining) => `You have used 80% of this month's budget. ${remaining} EGP left.`,
  },
};

const RESET_MONTH_COPY = {
  ar: {
    title: 'هل تود إعادة تعيين الشهر ده؟',
    messageWithBudget: (countPhrase, budget) =>
      `هيتم مسح ${countPhrase} من الشهر ده. الميزانية هتفضل ${budget} جنيه زي ما هي.`,
    messageWithoutBudget: (countPhrase) =>
      `هيتم مسح ${countPhrase} من الشهر ده. مفيش ميزانية محددة الشهر ده.`,
    confirm: 'نعم',
    cancel: 'لا',
    confirmedWithBudget: (countPhrase, budget) =>
      `تم مسح ${countPhrase}. الميزانية زي ما هي: ${budget} جنيه`,
    confirmedWithoutBudget: (countPhrase) =>
      `تم مسح ${countPhrase}. مفيش ميزانية محددة الشهر ده.`,
    failed: 'حصل خطأ ولم يتم مسح معاملات الشهر ده. حاول تاني.',
  },
  en: {
    title: 'Reset this month?',
    messageWithBudget: (countPhrase, budget) =>
      `${countPhrase} will be deleted from this month. The budget stays at ${budget} EGP.`,
    messageWithoutBudget: (countPhrase) =>
      `${countPhrase} will be deleted from this month. No budget is set for this month.`,
    confirm: 'Yes',
    cancel: 'No',
    confirmedWithBudget: (countPhrase, budget) =>
      `Cleared ${countPhrase}. The budget is unchanged at ${budget} EGP`,
    confirmedWithoutBudget: (countPhrase) =>
      `Cleared ${countPhrase}. No budget is set for this month.`,
    failed: "Could not reset this month's transactions. Please try again.",
  },
};

async function isNotificationPermissionGranted() {
  const settings = await Notifications.getPermissionsAsync();
  return (
    settings.granted ||
    settings.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL
  );
}

async function requestNotificationPermissionSilently() {
  try {
    const settings = await Notifications.getPermissionsAsync();
    const granted =
      settings.granted ||
      settings.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL;
    if (!granted && settings.canAskAgain !== false) {
      await Notifications.requestPermissionsAsync();
    }
  } catch {
    // Handle denied or unavailable notification permissions silently.
  }
}

async function sendBudgetThresholdNotification(remaining, language) {
  try {
    const allowed = await isNotificationPermissionGranted();
    if (!allowed) {
      return;
    }
    const copy = BUDGET_ALERT_COPY[language === 'ar' ? 'ar' : 'en'];
    await Notifications.scheduleNotificationAsync({
      content: {
        title: copy.title,
        body: copy.body(remaining),
      },
      trigger: null,
    });
  } catch {
    // Ignore local notification failures so the app continues cleanly.
  }
}

function AppContent({ onHydrateTheme, onResetTheme }) {
  const { colors, isDark, navigationTheme } = useTheme();
  const [phase, setPhase] = useState('loading');
  const [language, setLanguage] = useState('ar');
  const [transactions, setTransactions] = useState([]);
  const [budgets, setBudgets] = useState({});
  const [budgetAlerts, setBudgetAlerts] = useState({});
  const [activeMonthKey, setActiveMonthKey] = useState(() => getMonthKey());
  const [isSummaryReady, setIsSummaryReady] = useState(false);
  const [mainFocusTarget, setMainFocusTarget] = useState('heading');
  const [focusRequestId, setFocusRequestId] = useState(0);

  const navigationRef = useNavigationContainerRef();
  const phaseRef = useRef('loading');
  const languageRef = useRef('ar');
  const transactionsRef = useRef([]);
  const budgetsRef = useRef({});
  const budgetAlertsRef = useRef({});
  const activeMonthKeyRef = useRef(activeMonthKey);
  const appStateRef = useRef(AppState.currentState);
  const monthSyncInFlightRef = useRef(false);
  const announceTimerRef = useRef(null);
  const isMountedRef = useRef(true);

  const announceAfterAlert = (message) => {
    if (announceTimerRef.current) {
      clearTimeout(announceTimerRef.current);
    }
    announceTimerRef.current = setTimeout(() => {
      announceTimerRef.current = null;
      AccessibilityInfo.announceForAccessibility(message);
    }, 350);
  };

  const syncCurrentMonth = useCallback(async () => {
    if (phaseRef.current !== 'ready' || monthSyncInFlightRef.current) {
      return;
    }

    monthSyncInFlightRef.current = true;
    const nowMonthKey = getMonthKey();
    const monthChanged = nowMonthKey !== activeMonthKeyRef.current;

    if (monthChanged) {
      setIsSummaryReady(false);
    }

    let carriedOver = false;
    try {
      const result = await ensureCurrentMonthBudget(budgetsRef.current, nowMonthKey);
      if (!isMountedRef.current) {
        return;
      }
      carriedOver = result.carriedOver;
      if (carriedOver && !isValidBudget(budgetsRef.current[nowMonthKey])) {
        const merged = {
          ...budgetsRef.current,
          [nowMonthKey]: result.budgets[nowMonthKey],
        };
        budgetsRef.current = merged;
        setBudgets(merged);
      }
    } catch (error) {
      console.error('Failed to sync current month budget:', error);
    } finally {
      monthSyncInFlightRef.current = false;
      if (isMountedRef.current) {
        if (monthChanged) {
          activeMonthKeyRef.current = nowMonthKey;
          setActiveMonthKey(nowMonthKey);
        }
        if (monthChanged || carriedOver) {
          setMainFocusTarget('summary');
          setFocusRequestId((n) => n + 1);
        }
        if (monthChanged) {
          setIsSummaryReady(true);
        }
      }
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;

    async function hydrate() {
      const state = await loadAppState();
      if (!isMountedRef.current) {
        return;
      }
      onHydrateTheme(state.themePreference);
      const monthKey = getMonthKey();
      transactionsRef.current = state.transactions;
      budgetAlertsRef.current = state.budgetAlerts;
      activeMonthKeyRef.current = monthKey;
      setTransactions(state.transactions);
      setBudgetAlerts(state.budgetAlerts);
      setActiveMonthKey(monthKey);

      if (state.firstLaunchDone && state.language) {
        let finalBudgets = state.budgets;
        let carriedOver = false;
        try {
          const result = await ensureCurrentMonthBudget(state.budgets, monthKey);
          finalBudgets = result.budgets;
          carriedOver = result.carriedOver;
        } catch (error) {
          console.error('Failed to carry over budget:', error);
        }
        if (!isMountedRef.current) {
          return;
        }
        budgetsRef.current = finalBudgets;
        languageRef.current = state.language;
        setBudgets(finalBudgets);
        setLanguage(state.language);
        setIsSummaryReady(true);
        setMainFocusTarget(carriedOver ? 'summary' : 'heading');
        if (carriedOver) {
          setFocusRequestId((n) => n + 1);
        }
        phaseRef.current = 'ready';
        setPhase('ready');
      } else {
        budgetsRef.current = state.budgets;
        setBudgets(state.budgets);
        setIsSummaryReady(true);
        phaseRef.current = 'welcome';
        setPhase('welcome');
      }
    }

    hydrate();
    requestNotificationPermissionSilently();

    return () => {
      isMountedRef.current = false;
      if (announceTimerRef.current) {
        clearTimeout(announceTimerRef.current);
      }
    };
  }, [onHydrateTheme]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextAppState) => {
      const prevAppState = appStateRef.current;
      appStateRef.current = nextAppState;
      if (prevAppState !== 'active' && nextAppState === 'active') {
        syncCurrentMonth();
      }
    });

    return () => {
      subscription.remove();
    };
  }, [syncCurrentMonth]);

  const handleWelcomeNext = () => {
    phaseRef.current = 'language';
    setPhase('language');
  };

  const handleSelectLanguage = async (chosenLanguage) => {
    try {
      await saveOnboardingChoice(chosenLanguage);
    } catch (error) {
      console.error('Failed to save language choice:', error);
    }
    const monthKey = getMonthKey();
    let finalBudgets = budgetsRef.current;
    let carriedOver = false;
    try {
      const result = await ensureCurrentMonthBudget(budgetsRef.current, monthKey);
      finalBudgets = result.budgets;
      carriedOver = result.carriedOver;
    } catch (error) {
      console.error('Failed to carry over budget:', error);
    }
    budgetsRef.current = finalBudgets;
    activeMonthKeyRef.current = monthKey;
    languageRef.current = chosenLanguage;
    setBudgets(finalBudgets);
    setActiveMonthKey(monthKey);
    setLanguage(chosenLanguage);
    setIsSummaryReady(true);
    setMainFocusTarget(carriedOver ? 'summary' : 'heading');
    if (carriedOver) {
      setFocusRequestId((n) => n + 1);
    }
    phaseRef.current = 'ready';
    setPhase('ready');
  };

  const handleChangeLanguage = async (nextLanguage) => {
    languageRef.current = nextLanguage;
    setLanguage(nextLanguage);
    try {
      await saveLanguage(nextLanguage);
    } catch (error) {
      console.error('Failed to save language:', error);
    }
  };

  const handleMainScreenFocus = () => {
    const nowMonthKey = getMonthKey();
    if (nowMonthKey !== activeMonthKeyRef.current) {
      syncCurrentMonth();
    }
  };

  const handleSaveTransaction = async (newTransaction, navigation) => {
    const updated = [newTransaction, ...transactionsRef.current];
    transactionsRef.current = updated;
    setTransactions(updated);
    try {
      await saveTransactions(updated);
    } catch (error) {
      console.error('Failed to save transaction:', error);
    }

    const txMonthKey = getMonthKey(new Date(newTransaction.timestamp));
    if (txMonthKey !== activeMonthKeyRef.current) {
      try {
        const result = await ensureCurrentMonthBudget(budgetsRef.current, txMonthKey);
        if (result.carriedOver) {
          budgetsRef.current = result.budgets;
          setBudgets(result.budgets);
        }
      } catch (error) {
        console.error('Failed to carry over budget:', error);
      }
      activeMonthKeyRef.current = txMonthKey;
      setActiveMonthKey(txMonthKey);
    }
    const monthBudget = budgetsRef.current[txMonthKey];
    const hasMonthBudget = isValidBudget(monthBudget);

    if (hasMonthBudget && !budgetAlertsRef.current[txMonthKey]) {
      const newMonthSpent = sumTransactionsForMonth(updated, txMonthKey);
      const spentCents = Math.round(newMonthSpent * 100);
      const budgetCents = Math.round(monthBudget * 100);

      if (spentCents * 100 >= budgetCents * 80) {
        const updatedAlerts = { ...budgetAlertsRef.current, [txMonthKey]: true };
        budgetAlertsRef.current = updatedAlerts;
        setBudgetAlerts(updatedAlerts);
        try {
          await saveBudgetAlerts(updatedAlerts);
        } catch (error) {
          console.error('Failed to save budget alert flag:', error);
        }
        const remaining = Math.max(0, roundMoney(monthBudget - newMonthSpent));
        sendBudgetThresholdNotification(remaining, languageRef.current);
      }
    }

    if (navigation?.canGoBack?.()) {
      navigation.goBack();
    }
  };

  const handleSaveBudget = async (amount, navigation) => {
    const monthKey = getMonthKey();
    const prevBudget = budgetsRef.current[monthKey];
    const budgetChanged = prevBudget !== amount;
    const updated = { ...budgetsRef.current, [monthKey]: amount };
    budgetsRef.current = updated;
    activeMonthKeyRef.current = monthKey;
    setBudgets(updated);
    setActiveMonthKey(monthKey);

    try {
      await saveBudgets(updated);
    } catch (error) {
      console.error('Failed to save budget:', error);
    }

    if (budgetChanged && budgetAlertsRef.current[monthKey]) {
      const updatedAlerts = { ...budgetAlertsRef.current };
      delete updatedAlerts[monthKey];
      budgetAlertsRef.current = updatedAlerts;
      setBudgetAlerts(updatedAlerts);
      try {
        await saveBudgetAlerts(updatedAlerts);
      } catch (error) {
        console.error('Failed to clear budget alert flag:', error);
      }
    }

    if (navigation?.canGoBack?.()) {
      navigation.goBack();
    }
  };

  const confirmResetCurrentMonth = async () => {
    const activeLanguage = languageRef.current === 'ar' ? 'ar' : 'en';
    const copy = RESET_MONTH_COPY[activeLanguage];
    const monthKey = getMonthKey();
    const currentTransactions = transactionsRef.current;
    const remainingTransactions = removeTransactionsForMonth(currentTransactions, monthKey);
    const deletedCount = currentTransactions.length - remainingTransactions.length;

    if (deletedCount === 0) {
      return;
    }

    try {
      await saveTransactions(remainingTransactions);
    } catch (error) {
      console.error('Failed to reset month transactions:', error);
      announceAfterAlert(copy.failed);
      return;
    }

    transactionsRef.current = remainingTransactions;
    setTransactions(remainingTransactions);

    if (monthKey !== activeMonthKeyRef.current) {
      activeMonthKeyRef.current = monthKey;
      setActiveMonthKey(monthKey);
    }

    if (budgetAlertsRef.current[monthKey]) {
      const updatedAlerts = { ...budgetAlertsRef.current };
      delete updatedAlerts[monthKey];
      budgetAlertsRef.current = updatedAlerts;
      setBudgetAlerts(updatedAlerts);
      try {
        await saveBudgetAlerts(updatedAlerts);
      } catch (error) {
        console.error('Failed to clear budget alert flag:', error);
      }
    }

    if (navigationRef.isReady() && navigationRef.getCurrentRoute()?.name !== 'Main') {
      navigationRef.navigate('Main');
    }

    const countPhrase = formatTransactionCount(deletedCount, activeLanguage);
    const rawMonthBudget = budgetsRef.current[monthKey];
    const confirmationText = isValidBudget(rawMonthBudget)
      ? copy.confirmedWithBudget(countPhrase, roundMoney(rawMonthBudget))
      : copy.confirmedWithoutBudget(countPhrase);

    announceAfterAlert(confirmationText);
  };

  const handleResetMonthPress = () => {
    const activeLanguage = languageRef.current === 'ar' ? 'ar' : 'en';
    const copy = RESET_MONTH_COPY[activeLanguage];
    const monthKey = getMonthKey();
    const currentMonthCount = getTransactionsForMonth(
      transactionsRef.current,
      monthKey
    ).length;

    if (currentMonthCount === 0) {
      return;
    }

    const countPhrase = formatTransactionCount(currentMonthCount, activeLanguage);
    const rawMonthBudget = budgetsRef.current[monthKey];
    const message = isValidBudget(rawMonthBudget)
      ? copy.messageWithBudget(countPhrase, roundMoney(rawMonthBudget))
      : copy.messageWithoutBudget(countPhrase);

    Alert.alert(copy.title, message, [
      {
        text: copy.confirm,
        style: 'destructive',
        onPress: () => {
          confirmResetCurrentMonth();
        },
      },
      { text: copy.cancel, style: 'cancel' },
    ]);
  };

  const handleResetAppData = async () => {
    if (!__DEV__) {
      return;
    }
    try {
      await clearAllAppData();
    } catch (error) {
      console.error('Failed to clear app data:', error);
    }
    const monthKey = getMonthKey();
    transactionsRef.current = [];
    budgetsRef.current = {};
    budgetAlertsRef.current = {};
    activeMonthKeyRef.current = monthKey;
    languageRef.current = 'ar';
    setTransactions([]);
    setBudgets({});
    setBudgetAlerts({});
    setActiveMonthKey(monthKey);
    setLanguage('ar');
    onResetTheme();
    setMainFocusTarget('heading');
    setIsSummaryReady(true);
    phaseRef.current = 'welcome';
    setPhase('welcome');
  };

  const rawBudget = budgets[activeMonthKey];
  const currentBudget = isValidBudget(rawBudget) ? rawBudget : null;
  const currentMonthTransactions = getTransactionsForMonth(transactions, activeMonthKey);
  const monthlySpent = sumTransactionsForMonth(transactions, activeMonthKey);
  const currentMonthLastTransaction = currentMonthTransactions[0] || null;

  if (phase === 'loading') {
    return (
      <View style={[styles.loading, { backgroundColor: colors.background }]}>
        <StatusBar style={isDark ? 'light' : 'dark'} />
      </View>
    );
  }

  if (phase === 'welcome') {
    return (
      <>
        <StatusBar style={isDark ? 'light' : 'dark'} />
        <WelcomeScreen onNext={handleWelcomeNext} />
      </>
    );
  }

  if (phase === 'language') {
    return (
      <>
        <StatusBar style={isDark ? 'light' : 'dark'} />
        <LanguageScreen onSelectLanguage={handleSelectLanguage} />
      </>
    );
  }

  return (
    <SafeAreaProvider style={{ backgroundColor: colors.background }}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <NavigationContainer ref={navigationRef} theme={navigationTheme}>
        <Stack.Navigator
          initialRouteName="Main"
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.background },
          }}
        >
          <Stack.Screen name="Main">
            {({ navigation }) => (
              <MainScreen
                navigation={navigation}
                language={language}
                monthlyBudget={currentBudget}
                monthlySpent={monthlySpent}
                lastTransaction={currentMonthLastTransaction}
                currentMonthTransactionCount={currentMonthTransactions.length}
                isSummaryReady={isSummaryReady}
                focusTarget={mainFocusTarget}
                focusRequestId={focusRequestId}
                onScreenFocus={handleMainScreenFocus}
                onOpenBudget={() => navigation.navigate('Budget')}
                onOpenRecord={() => navigation.navigate('Record')}
                onOpenHistory={() => navigation.navigate('History')}
                onOpenSettings={() => navigation.navigate('Settings')}
                onResetMonth={handleResetMonthPress}
                onResetAppData={__DEV__ ? handleResetAppData : undefined}
              />
            )}
          </Stack.Screen>

          <Stack.Screen name="Budget">
            {({ navigation }) => (
              <BudgetScreen
                navigation={navigation}
                language={language}
                initialBudget={currentBudget}
                onSave={(amount) => handleSaveBudget(amount, navigation)}
                onBack={() => {
                  if (navigation.canGoBack()) {
                    navigation.goBack();
                  }
                }}
              />
            )}
          </Stack.Screen>

          <Stack.Screen name="Record">
            {({ navigation }) => (
              <RecordTransactionScreen
                navigation={navigation}
                language={language}
                onSave={(tx) => handleSaveTransaction(tx, navigation)}
                onBack={() => {
                  if (navigation.canGoBack()) {
                    navigation.goBack();
                  }
                }}
              />
            )}
          </Stack.Screen>

          <Stack.Screen name="History">
            {({ navigation }) => (
              <HistoryScreen
                navigation={navigation}
                language={language}
                transactions={transactions}
                onBack={() => {
                  if (navigation.canGoBack()) {
                    navigation.goBack();
                  }
                }}
              />
            )}
          </Stack.Screen>

          <Stack.Screen name="Settings">
            {({ navigation }) => (
              <SettingsScreen
                navigation={navigation}
                language={language}
                onChangeLanguage={handleChangeLanguage}
                onBack={() => {
                  if (navigation.canGoBack()) {
                    navigation.goBack();
                  }
                }}
              />
            )}
          </Stack.Screen>
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}

export default function App() {
  const [themePreference, setThemePreference] = useState('system');

  const handleHydrateTheme = useCallback((storedPreference) => {
    setThemePreference(storedPreference);
  }, []);

  const handleResetTheme = useCallback(() => {
    setThemePreference('system');
  }, []);

  const handleChangeTheme = useCallback(async (nextPreference) => {
    setThemePreference(nextPreference);
    try {
      await saveThemePreference(nextPreference);
    } catch (error) {
      console.error('Failed to save theme preference:', error);
    }
  }, []);

  return (
    <ThemeProvider preference={themePreference} setPreference={handleChangeTheme}>
      <AppContent
        onHydrateTheme={handleHydrateTheme}
        onResetTheme={handleResetTheme}
      />
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
  },
});
