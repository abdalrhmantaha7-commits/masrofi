import { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { isValidBudget, roundMoney } from '../storage';
import { useTheme } from '../theme';

const COPY = {
  ar: {
    setHeading: 'إعداد الميزانية',
    changeHeading: 'تعديل الميزانية',
    changeInstruction: 'اكتب المبلغ الجديد للميزانية',
    budgetLabel: 'الميزانية الشهرية',
    budgetHint: 'أدخل إجمالي الميزانية المخصصة لهذا الشهر بالأرقام',
    save: 'حفظ',
    saveHint: 'يحفظ الميزانية الشهرية ويعود إلى الشاشة الرئيسية',
    done: 'تم',
    doneHint: 'يحفظ الميزانية الجديدة ويعود إلى الشاشة الرئيسية',
    back: 'رجوع',
    backHint: 'يرجع للشاشة الرئيسية',
    invalidBudget: 'يرجى إدخال مبلغ صحيح أكبر من صفر',
  },
  en: {
    setHeading: 'Set budget',
    changeHeading: 'Change budget',
    changeInstruction: 'Enter the new budget amount',
    budgetLabel: 'Monthly budget',
    budgetHint: 'Enter your total budget for this month using numbers',
    save: 'Save',
    saveHint: 'Saves the monthly budget and returns to the main screen',
    done: 'Done',
    doneHint: 'Saves the new budget and returns to the main screen',
    back: 'Back',
    backHint: 'Returns to the main screen',
    invalidBudget: 'Please enter a valid amount greater than zero',
  },
};

function parseBudget(raw) {
  const normalized = raw
    .trim()
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660))
    .replace(/[,٫]/g, '.');
  if (!/^(\d+(\.\d+)?|\.\d+)$/.test(normalized)) {
    return null;
  }
  const value = Number(normalized);
  if (!Number.isFinite(value) || value <= 0) {
    return null;
  }
  return roundMoney(value);
}

export default function BudgetScreen({ navigation, language, initialBudget, onSave, onBack }) {
  const { colors } = useTheme();
  const headingRef = useRef(null);
  const isChangeMode = isValidBudget(initialBudget);
  const [budgetInput, setBudgetInput] = useState(
    isChangeMode ? String(roundMoney(initialBudget)) : ''
  );
  const [errorMessage, setErrorMessage] = useState('');

  const isRtl = language === 'ar';
  const t = COPY[isRtl ? 'ar' : 'en'];
  const directionalText = isRtl ? styles.textRtl : styles.textLtr;
  const headingText = isChangeMode ? t.changeHeading : t.setHeading;
  const confirmLabel = isChangeMode ? t.done : t.save;
  const confirmHint = isChangeMode ? t.doneHint : t.saveHint;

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

  const handleSave = () => {
    const parsedBudget = parseBudget(budgetInput);
    if (parsedBudget === null) {
      setErrorMessage(t.invalidBudget);
      AccessibilityInfo.announceForAccessibility(t.invalidBudget);
      return;
    }

    Keyboard.dismiss();
    setErrorMessage('');
    onSave(parsedBudget);
  };

  const handleBack = () => {
    Keyboard.dismiss();
    onBack();
  };

  return (
    <View
      style={[styles.flex, { backgroundColor: colors.background }]}
      collapsable={false}
      onAccessibilityEscape={handleBack}
    >
      <KeyboardAvoidingView
        style={[styles.flex, { backgroundColor: colors.background }]}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={[styles.flex, { backgroundColor: colors.background }]}
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.header}>
            <View style={[styles.topBar, isRtl ? styles.rowReverse : styles.rowNormal]}>
              <Pressable
                onPress={handleBack}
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
              {headingText}
            </Text>
          </View>

          <View style={styles.form}>
            {isChangeMode ? (
              <Text
                style={[styles.instruction, directionalText, { color: colors.textSecondary }]}
                accessibilityRole="text"
                accessibilityLanguage={language}
              >
                {t.changeInstruction}
              </Text>
            ) : null}

            <View style={styles.fieldGroup}>
              <Text
                style={[styles.label, directionalText, { color: colors.textPrimary }]}
                accessibilityElementsHidden={true}
                importantForAccessibility="no-hide-descendants"
              >
                {t.budgetLabel}
              </Text>
              <TextInput
                value={budgetInput}
                onChangeText={(text) => {
                  setBudgetInput(text);
                  if (errorMessage) {
                    setErrorMessage('');
                  }
                }}
                keyboardType="decimal-pad"
                placeholder="0"
                placeholderTextColor={colors.placeholder}
                accessibilityLabel={t.budgetLabel}
                accessibilityHint={t.budgetHint}
                accessibilityLanguage={language}
                style={[
                  styles.input,
                  styles.budgetInput,
                  directionalText,
                  {
                    backgroundColor: colors.inputBackground,
                    borderColor: colors.inputBorder,
                    color: colors.textPrimary,
                  },
                ]}
              />
            </View>

            {errorMessage ? (
              <Text
                accessibilityRole="alert"
                accessibilityLiveRegion="assertive"
                accessibilityLanguage={language}
                style={[styles.errorText, directionalText, { color: colors.danger }]}
              >
                {errorMessage}
              </Text>
            ) : null}
          </View>

          <View style={styles.actions}>
            <Pressable
              onPress={handleSave}
              accessibilityRole="button"
              accessibilityLabel={confirmLabel}
              accessibilityHint={confirmHint}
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
                {confirmLabel}
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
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
    gap: 28,
  },
  header: {
    width: '100%',
    gap: 12,
  },
  topBar: {
    width: '100%',
    alignItems: 'center',
  },
  rowReverse: {
    flexDirection: 'row-reverse',
  },
  rowNormal: {
    flexDirection: 'row',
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
  form: {
    width: '100%',
    gap: 20,
  },
  instruction: {
    fontSize: 17,
    fontWeight: '500',
    lineHeight: 24,
  },
  fieldGroup: {
    width: '100%',
    gap: 8,
  },
  label: {
    fontSize: 18,
    fontWeight: '600',
  },
  input: {
    width: '100%',
    minHeight: 52,
    borderWidth: 2,
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  budgetInput: {
    fontSize: 28,
    fontWeight: '700',
    minHeight: 64,
  },
  errorText: {
    fontSize: 16,
    fontWeight: '600',
  },
  actions: {
    width: '100%',
    gap: 16,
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
});
