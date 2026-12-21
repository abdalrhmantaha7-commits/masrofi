import AsyncStorage from '@react-native-async-storage/async-storage';

const KEYS = {
  FIRST_LAUNCH_DONE: '@masrofi:first_launch_done',
  LANGUAGE: '@masrofi:language',
  TRANSACTIONS: '@masrofi:transactions',
  BUDGETS: '@masrofi:budgets',
  BUDGET_ALERTS: '@masrofi:budget_alerts',
};

export function roundMoney(value) {
  return Math.round(value * 100) / 100;
}

export function getMonthKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export function shiftMonthKey(monthKey, deltaMonths) {
  const [yearStr, monthStr] = monthKey.split('-');
  const year = Number(yearStr);
  const monthIndex = Number(monthStr) - 1;
  const shifted = new Date(year, monthIndex + deltaMonths, 1);
  return getMonthKey(shifted);
}

export function getTransactionsForMonth(transactions, monthKey = getMonthKey()) {
  return transactions
    .filter((tx) => {
      if (!tx || typeof tx.amount !== 'number' || !Number.isFinite(tx.amount)) {
        return false;
      }
      const txDate = new Date(tx.timestamp);
      if (Number.isNaN(txDate.getTime())) {
        return false;
      }
      return getMonthKey(txDate) === monthKey;
    })
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
}

export function sumTransactionsForMonth(transactions, monthKey = getMonthKey()) {
  const monthTransactions = getTransactionsForMonth(transactions, monthKey);
  let total = 0;
  for (const tx of monthTransactions) {
    total += tx.amount;
  }
  return roundMoney(total);
}

export async function loadAppState() {
  try {
    const entries = await AsyncStorage.multiGet([
      KEYS.FIRST_LAUNCH_DONE,
      KEYS.LANGUAGE,
      KEYS.TRANSACTIONS,
      KEYS.BUDGETS,
      KEYS.BUDGET_ALERTS,
    ]);
    const map = Object.fromEntries(entries);
    const firstLaunchDone = map[KEYS.FIRST_LAUNCH_DONE] === 'true';
    const storedLanguage = map[KEYS.LANGUAGE];
    const language = storedLanguage === 'en' || storedLanguage === 'ar' ? storedLanguage : null;

    let transactions = [];
    if (map[KEYS.TRANSACTIONS]) {
      const parsed = JSON.parse(map[KEYS.TRANSACTIONS]);
      if (Array.isArray(parsed)) {
        transactions = parsed;
      }
    }

    let budgets = {};
    if (map[KEYS.BUDGETS]) {
      const parsedBudgets = JSON.parse(map[KEYS.BUDGETS]);
      if (parsedBudgets && typeof parsedBudgets === 'object' && !Array.isArray(parsedBudgets)) {
        budgets = parsedBudgets;
      }
    }

    let budgetAlerts = {};
    if (map[KEYS.BUDGET_ALERTS]) {
      const parsedAlerts = JSON.parse(map[KEYS.BUDGET_ALERTS]);
      if (parsedAlerts && typeof parsedAlerts === 'object' && !Array.isArray(parsedAlerts)) {
        budgetAlerts = parsedAlerts;
      }
    }

    return { firstLaunchDone, language, transactions, budgets, budgetAlerts };
  } catch (error) {
    console.error('Failed to load app state:', error);
    return {
      firstLaunchDone: false,
      language: null,
      transactions: [],
      budgets: {},
      budgetAlerts: {},
    };
  }
}

export async function saveOnboardingChoice(language) {
  await AsyncStorage.multiSet([
    [KEYS.FIRST_LAUNCH_DONE, 'true'],
    [KEYS.LANGUAGE, language],
  ]);
}

export async function saveTransactions(transactions) {
  await AsyncStorage.setItem(KEYS.TRANSACTIONS, JSON.stringify(transactions));
}

export async function saveBudgets(budgets) {
  await AsyncStorage.setItem(KEYS.BUDGETS, JSON.stringify(budgets));
}

export async function saveBudgetAlerts(budgetAlerts) {
  await AsyncStorage.setItem(KEYS.BUDGET_ALERTS, JSON.stringify(budgetAlerts));
}

export async function clearAllAppData() {
  await AsyncStorage.multiRemove([
    KEYS.FIRST_LAUNCH_DONE,
    KEYS.LANGUAGE,
    KEYS.TRANSACTIONS,
    KEYS.BUDGETS,
    KEYS.BUDGET_ALERTS,
  ]);
}
