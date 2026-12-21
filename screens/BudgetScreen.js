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

const COPY = {
  ar: {
    heading: 'إعداد الميزانية',
    budgetLabel: 'الميزانية الشهرية',
    budgetHint: 'أدخل إجمالي الميزانية المخصصة لهذا الشهر بالأرقام',
    save: 'حفظ',
    saveHint: 'يحفظ الميزانية الشهرية ويعود إلى الشاشة الرئيسية',
    back: 'رجوع',
    backHint: 'يعود إلى الشاشة الرئيسية دون حفظ',
    invalidBudget: 'يرجى إدخال مبلغ صحيح أكبر من صفر',
  },
  en: {
    heading: 'Set budget',
    budgetLabel: 'Monthly budget',
    budgetHint: 'Enter your total budget for this month using numbers',
    save: 'Save',
    saveHint: 'Saves the monthly budget and returns to the main screen',
    back: 'Back',
    backHint: 'Returns to the main screen without saving',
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
  return Math.round(value * 100) / 100;
}

export default function BudgetScreen({ language, initialBudget, onSave, onBack }) {
  const headingRef = useRef(null);
  const [budgetInput, setBudgetInput] = useState(
    initialBudget != null ? String(initialBudget) : ''
  );
  const [errorMessage, setErrorMessage] = useState('');

  const isRtl = language === 'ar';
  const t = COPY[isRtl ? 'ar' : 'en'];
  const directionalText = isRtl ? styles.textRtl : styles.textLtr;

  useEffect(() => {
    const timer = setTimeout(() => {
      if (headingRef.current) {
        AccessibilityInfo.sendAccessibilityEvent(headingRef.current, 'focus');
      }
    }, 150);
    return () => clearTimeout(timer);
  }, []);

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
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        <Text
          ref={headingRef}
          style={[styles.heading, directionalText]}
          accessibilityRole="header"
          accessibilityLanguage={language}
        >
          {t.heading}
        </Text>

        <View style={styles.form}>
          <View style={styles.fieldGroup}>
            <Text
              style={[styles.label, directionalText]}
              accessibilityElementsHidden={true}
              importantForAccessibility="no"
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
              placeholderTextColor="#4B5563"
              accessibilityLabel={t.budgetLabel}
              accessibilityHint={t.budgetHint}
              accessibilityLanguage={language}
              style={[styles.input, styles.budgetInput, directionalText]}
            />
          </View>

          {errorMessage ? (
            <Text
              accessibilityRole="alert"
              accessibilityLiveRegion="assertive"
              accessibilityLanguage={language}
              style={[styles.errorText, directionalText]}
            >
              {errorMessage}
            </Text>
          ) : null}
        </View>

        <View style={styles.actions}>
          <Pressable
            onPress={handleSave}
            accessibilityRole="button"
            accessibilityLabel={t.save}
            accessibilityHint={t.saveHint}
            accessibilityLanguage={language}
            style={({ pressed }) => [
              styles.button,
              styles.primaryButton,
              pressed && styles.primaryButtonPressed,
            ]}
          >
            <Text style={[styles.primaryButtonText, isRtl ? styles.dirRtl : styles.dirLtr]}>
              {t.save}
            </Text>
          </Pressable>

          <Pressable
            onPress={handleBack}
            accessibilityRole="button"
            accessibilityLabel={t.back}
            accessibilityHint={t.backHint}
            accessibilityLanguage={language}
            style={({ pressed }) => [
              styles.button,
              styles.secondaryButton,
              pressed && styles.secondaryButtonPressed,
            ]}
          >
            <Text style={[styles.secondaryButtonText, isRtl ? styles.dirRtl : styles.dirLtr]}>
              {t.back}
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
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
    gap: 28,
  },
  heading: {
    fontSize: 30,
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
  form: {
    width: '100%',
    gap: 20,
  },
  fieldGroup: {
    width: '100%',
    gap: 8,
  },
  label: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  input: {
    width: '100%',
    minHeight: 52,
    borderWidth: 2,
    borderColor: '#374151',
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    color: '#111827',
  },
  budgetInput: {
    fontSize: 28,
    fontWeight: '700',
    minHeight: 64,
  },
  errorText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#991B1B',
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
});
