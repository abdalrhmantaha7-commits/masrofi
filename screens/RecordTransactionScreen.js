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

import { normalizeNote } from '../storage';
import { useTheme } from '../theme';

const COPY = {
  ar: {
    heading: 'تسجيل معاملة',
    amountLabel: 'المبلغ',
    amountHint: 'أدخل مبلغ المعاملة بالأرقام',
    noteLabel: 'ملاحظة',
    noteHint: 'أدخل ملاحظة اختيارية للمعاملة',
    save: 'حفظ',
    saveHint: 'يحفظ المعاملة ويعود إلى الشاشة الرئيسية',
    back: 'رجوع',
    backHint: 'يرجع للشاشة الرئيسية',
    invalidAmount: 'يرجى إدخال مبلغ صحيح أكبر من صفر',
  },
  en: {
    heading: 'Record transaction',
    amountLabel: 'Amount',
    amountHint: 'Enter the transaction amount using numbers',
    noteLabel: 'Note',
    noteHint: 'Enter an optional note for the transaction',
    save: 'Save',
    saveHint: 'Saves the transaction and returns to the main screen',
    back: 'Back',
    backHint: 'Returns to the main screen',
    invalidAmount: 'Please enter a valid amount greater than zero',
  },
};

function parseAmount(raw) {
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
  return value;
}

export default function RecordTransactionScreen({ navigation, language, onSave, onBack }) {
  const { colors } = useTheme();
  const headingRef = useRef(null);
  const noteInputRef = useRef('');
  const [amountInput, setAmountInput] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const isRtl = language === 'ar';
  const t = COPY[isRtl ? 'ar' : 'en'];
  const directionalText = isRtl ? styles.textRtl : styles.textLtr;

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
    const parsedAmount = parseAmount(amountInput);
    if (parsedAmount === null) {
      setErrorMessage(t.invalidAmount);
      AccessibilityInfo.announceForAccessibility(t.invalidAmount);
      return;
    }

    Keyboard.dismiss();
    setErrorMessage('');
    onSave({
      id: String(Date.now()),
      amount: parsedAmount,
      note: normalizeNote(noteInputRef.current),
      timestamp: new Date().toISOString(),
    });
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
              {t.heading}
            </Text>
          </View>

          <View style={styles.form}>
            <View style={styles.fieldGroup}>
              <Text
                style={[styles.label, directionalText, { color: colors.textPrimary }]}
                accessibilityElementsHidden={true}
                importantForAccessibility="no-hide-descendants"
              >
                {t.amountLabel}
              </Text>
              <TextInput
                value={amountInput}
                onChangeText={(text) => {
                  setAmountInput(text);
                  if (errorMessage) {
                    setErrorMessage('');
                  }
                }}
                keyboardType="decimal-pad"
                placeholder="0"
                placeholderTextColor={colors.placeholder}
                accessibilityLabel={t.amountLabel}
                accessibilityHint={t.amountHint}
                accessibilityLanguage={language}
                style={[
                  styles.input,
                  styles.amountInput,
                  directionalText,
                  {
                    backgroundColor: colors.inputBackground,
                    borderColor: colors.inputBorder,
                    color: colors.textPrimary,
                  },
                ]}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text
                style={[styles.label, directionalText, { color: colors.textPrimary }]}
                accessibilityElementsHidden={true}
                importantForAccessibility="no-hide-descendants"
              >
                {t.noteLabel}
              </Text>
              <TextInput
                defaultValue=""
                onChangeText={(text) => {
                  noteInputRef.current = text;
                }}
                multiline={false}
                returnKeyType="done"
                placeholderTextColor={colors.placeholder}
                accessibilityLabel={t.noteLabel}
                accessibilityHint={t.noteHint}
                accessibilityLanguage={language}
                style={[
                  styles.input,
                  styles.noteInput,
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
              accessibilityLabel={t.save}
              accessibilityHint={t.saveHint}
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
                {t.save}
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
  amountInput: {
    fontSize: 28,
    fontWeight: '700',
    minHeight: 64,
  },
  noteInput: {
    fontSize: 18,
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
