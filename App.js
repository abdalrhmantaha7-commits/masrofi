import * as Notifications from 'expo-notifications';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import BudgetScreen from './screens/BudgetScreen';
import HistoryScreen from './screens/HistoryScreen';
import LanguageScreen from './screens/LanguageScreen';
import MainScreen from './screens/MainScreen';
import RecordTransactionScreen from './screens/RecordTransactionScreen';
import WelcomeScreen from './screens/WelcomeScreen';
import {
  clearAllAppData,
  getMonthKey,
  loadAppState,
  roundMoney,
  saveBudgetAlerts,
  saveBudgets,
  saveOnboardingChoice,
  saveTransactions,
  sumTransactionsForMonth,
} from './storage';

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

export default function App() {
  const [screen, setScreen] = useState('loading');
  const [language, setLanguage] = useState('ar');
  const [transactions, setTransactions] = useState([]);
  const [budgets, setBudgets] = useState({});
  const [budgetAlerts, setBudgetAlerts] = useState({});

  useEffect(() => {
    let active = true;

    async function hydrate() {
      const state = await loadAppState();
      if (!active) {
        return;
      }
      setTransactions(state.transactions);
      setBudgets(state.budgets);
      setBudgetAlerts(state.budgetAlerts);
      if (state.firstLaunchDone && state.language) {
        setLanguage(state.language);
        setScreen('main');
      } else {
        setScreen('welcome');
      }
    }

    hydrate();
    requestNotificationPermissionSilently();

    return () => {
      active = false;
    };
  }, []);

  const handleWelcomeNext = () => {
    setScreen('language');
  };

  const handleSelectLanguage = async (chosenLanguage) => {
    try {
      await saveOnboardingChoice(chosenLanguage);
    } catch (error) {
      console.error('Failed to save language choice:', error);
    }
    setLanguage(chosenLanguage);
    setScreen('main');
  };

  const handleSaveTransaction = async (newTransaction) => {
    const updated = [newTransaction, ...transactions];
    setTransactions(updated);
    try {
      await saveTransactions(updated);
    } catch (error) {
      console.error('Failed to save transaction:', error);
    }

    const txMonthKey = getMonthKey(new Date(newTransaction.timestamp));
    const monthBudget = budgets[txMonthKey];
    const hasMonthBudget =
      typeof monthBudget === 'number' && Number.isFinite(monthBudget) && monthBudget > 0;

    if (hasMonthBudget && !budgetAlerts[txMonthKey]) {
      const newMonthSpent = sumTransactionsForMonth(updated, txMonthKey);
      const spentCents = Math.round(newMonthSpent * 100);
      const budgetCents = Math.round(monthBudget * 100);

      if (spentCents * 100 >= budgetCents * 80) {
        const updatedAlerts = { ...budgetAlerts, [txMonthKey]: true };
        setBudgetAlerts(updatedAlerts);
        try {
          await saveBudgetAlerts(updatedAlerts);
        } catch (error) {
          console.error('Failed to save budget alert flag:', error);
        }
        const remaining = Math.max(0, roundMoney(monthBudget - newMonthSpent));
        sendBudgetThresholdNotification(remaining, language);
      }
    }

    setScreen('main');
  };

  const handleSaveBudget = async (amount) => {
    const monthKey = getMonthKey();
    const updated = { ...budgets, [monthKey]: amount };
    setBudgets(updated);
    try {
      await saveBudgets(updated);
    } catch (error) {
      console.error('Failed to save budget:', error);
    }
    setScreen('main');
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
    setTransactions([]);
    setBudgets({});
    setBudgetAlerts({});
    setLanguage('ar');
    setScreen('welcome');
  };

  const currentMonthKey = getMonthKey();
  const rawBudget = budgets[currentMonthKey];
  const currentBudget =
    typeof rawBudget === 'number' && Number.isFinite(rawBudget) && rawBudget > 0
      ? rawBudget
      : null;
  const monthlySpent = sumTransactionsForMonth(transactions, currentMonthKey);

  if (screen === 'loading') {
    return <View style={styles.loading} />;
  }

  if (screen === 'welcome') {
    return <WelcomeScreen onNext={handleWelcomeNext} />;
  }

  if (screen === 'language') {
    return <LanguageScreen onSelectLanguage={handleSelectLanguage} />;
  }

  if (screen === 'budget') {
    return (
      <BudgetScreen
        language={language}
        initialBudget={currentBudget}
        onSave={handleSaveBudget}
        onBack={() => setScreen('main')}
      />
    );
  }

  if (screen === 'record') {
    return (
      <RecordTransactionScreen
        language={language}
        onSave={handleSaveTransaction}
        onBack={() => setScreen('main')}
      />
    );
  }

  if (screen === 'history') {
    return (
      <HistoryScreen
        language={language}
        transactions={transactions}
        onBack={() => setScreen('main')}
      />
    );
  }

  return (
    <MainScreen
      language={language}
      monthlyBudget={currentBudget}
      monthlySpent={monthlySpent}
      lastTransaction={transactions[0] || null}
      onOpenBudget={() => setScreen('budget')}
      onOpenRecord={() => setScreen('record')}
      onOpenHistory={() => setScreen('history')}
      onResetAppData={__DEV__ ? handleResetAppData : undefined}
    />
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
});
