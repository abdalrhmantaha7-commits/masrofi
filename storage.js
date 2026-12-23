import AsyncStorage from '@react-native-async-storage/async-storage';

const KEYS = {
  FIRST_LAUNCH_DONE: '@masrofi:first_launch_done',
  LANGUAGE: '@masrofi:language',
  THEME: '@masrofi:theme',
  TRANSACTIONS: '@masrofi:transactions',
  BUDGETS: '@masrofi:budgets',
  BUDGET_ALERTS: '@masrofi:budget_alerts',
};

export function normalizeNote(raw) {
  if (typeof raw !== 'string') {
    return '';
  }
  const trimmed = raw.trim().replace(/\s+/g, ' ');
  if (trimmed.length < 2) {
    return trimmed;
  }
  const exactHalf = trimmed.length % 2 === 0 ? trimmed.length / 2 : -1;
  if (exactHalf > 0) {
    const first = trimmed.slice(0, exactHalf).trim();
    const second = trimmed.slice(exactHalf).trim();
    if (first && first === second) {
      return first;
    }
  }
  const spaceSplit = (trimmed.length - 1) % 2 === 0 ? (trimmed.length - 1) / 2 : -1;
  if (spaceSplit > 0 && trimmed[spaceSplit] === ' ') {
    const first = trimmed.slice(0, spaceSplit);
    const second = trimmed.slice(spaceSplit + 1);
    if (first && first === second) {
      return first;
    }
  }
  return trimmed;
}

export function roundMoney(value) {
  return Math.round(value * 100) / 100;
}

export function isValidBudget(value) {
  return typeof value === 'number' && Number.isFinite(value) && value > 0;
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

export function isTransactionInMonth(tx, monthKey = getMonthKey()) {
  if (!tx || typeof tx.amount !== 'number' || !Number.isFinite(tx.amount)) {
    return false;
  }
  if (
    tx.timestamp == null ||
    (typeof tx.timestamp !== 'string' && typeof tx.timestamp !== 'number') ||
    (typeof tx.timestamp === 'string' && tx.timestamp.trim() === '')
  ) {
    return false;
  }
  const txDate = new Date(tx.timestamp);
  if (Number.isNaN(txDate.getTime())) {
    return false;
  }
  return getMonthKey(txDate) === monthKey;
}

export function getTransactionsForMonth(transactions, monthKey = getMonthKey()) {
  return transactions
    .filter((tx) => isTransactionInMonth(tx, monthKey))
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
}

export function removeTransactionsForMonth(transactions, monthKey = getMonthKey()) {
  return transactions.filter((tx) => !isTransactionInMonth(tx, monthKey));
}

export function sumTransactionsForMonth(transactions, monthKey = getMonthKey()) {
  const monthTransactions = getTransactionsForMonth(transactions, monthKey);
  let total = 0;
  for (const tx of monthTransactions) {
    total += tx.amount;
  }
  return roundMoney(total);
}

export function formatTransactionCount(count, language) {
  if (language === 'ar') {
    if (count === 1) {
      return 'معاملة واحدة';
    }
    if (count === 2) {
      return 'معاملتين';
    }
    if (count >= 3 && count <= 10) {
      return `${count} معاملات`;
    }
    return `${count} معاملة`;
  }
  return count === 1 ? '1 transaction' : `${count} transactions`;
}

export async function ensureCurrentMonthBudget(existingBudgets, currentMonthKey = getMonthKey()) {
  let budgets = existingBudgets;
  if (!budgets || typeof budgets !== 'object' || Array.isArray(budgets)) {
    const state = await loadAppState();
    budgets = state.budgets;
  }

  if (isValidBudget(budgets[currentMonthKey])) {
    return { budgets, carriedOver: false, monthKey: currentMonthKey };
  }

  let candidateKey = currentMonthKey;
  for (let monthsBack = 1; monthsBack <= 24; monthsBack += 1) {
    candidateKey = shiftMonthKey(candidateKey, -1);
    const candidateBudget = budgets[candidateKey];
    if (isValidBudget(candidateBudget)) {
      const updatedBudgets = { ...budgets, [currentMonthKey]: candidateBudget };
      await saveBudgets(updatedBudgets);
      return { budgets: updatedBudgets, carriedOver: true, monthKey: currentMonthKey };
    }
  }

  return { budgets, carriedOver: false, monthKey: currentMonthKey };
}

export async function loadAppState() {
  try {
    const entries = await AsyncStorage.multiGet([
      KEYS.FIRST_LAUNCH_DONE,
      KEYS.LANGUAGE,
      KEYS.THEME,
      KEYS.TRANSACTIONS,
      KEYS.BUDGETS,
      KEYS.BUDGET_ALERTS,
    ]);
    const map = Object.fromEntries(entries);
    const firstLaunchDone = map[KEYS.FIRST_LAUNCH_DONE] === 'true';
    const storedLanguage = map[KEYS.LANGUAGE];
    const language = storedLanguage === 'en' || storedLanguage === 'ar' ? storedLanguage : null;
    const storedTheme = map[KEYS.THEME];
    const themePreference =
      storedTheme === 'system' || storedTheme === 'light' || storedTheme === 'dark'
        ? storedTheme
        : 'system';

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

    return { firstLaunchDone, language, themePreference, transactions, budgets, budgetAlerts };
  } catch (error) {
    console.error('Failed to load app state:', error);
    return {
      firstLaunchDone: false,
      language: null,
      themePreference: 'system',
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

export async function saveLanguage(language) {
  await AsyncStorage.setItem(KEYS.LANGUAGE, language);
}

export async function saveThemePreference(themePreference) {
  await AsyncStorage.setItem(KEYS.THEME, themePreference);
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
    KEYS.THEME,
    KEYS.TRANSACTIONS,
    KEYS.BUDGETS,
    KEYS.BUDGET_ALERTS,
  ]);
}
