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
    heading: 'تسجيل معاملة',
    amountLabel: 'المبلغ',
    amountHint: 'أدخل مبلغ المعاملة بالأرقام',
    noteLabel: 'ملاحظة',
    noteHint: 'أدخل ملاحظة اختيارية للمعاملة',
    save: 'حفظ',
    saveHint: 'يحفظ المعاملة ويعود إلى الشاشة الرئيسية',
    back: 'رجوع',
    backHint: 'يعود إلى الشاشة الرئيسية دون حفظ',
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
    backHint: 'Returns to the main screen without saving',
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

export default function RecordTransactionScreen({ language, onSave, onBack }) {
  const headingRef = useRef(null);
  const [amountInput, setAmountInput] = useState('');
  const [noteInput, setNoteInput] = useState('');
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
      note: noteInput.trim(),
      timestamp: new Date().toISOString(),
    });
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
              placeholderTextColor="#4B5563"
              accessibilityLabel={t.amountLabel}
              accessibilityHint={t.amountHint}
              accessibilityLanguage={language}
              style={[styles.input, styles.amountInput, directionalText]}
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text
              style={[styles.label, directionalText]}
              accessibilityElementsHidden={true}
              importantForAccessibility="no"
            >
              {t.noteLabel}
            </Text>
            <TextInput
              value={noteInput}
              onChangeText={setNoteInput}
              multiline={false}
              returnKeyType="done"
              accessibilityLabel={t.noteLabel}
              accessibilityHint={t.noteHint}
              accessibilityLanguage={language}
              style={[styles.input, styles.noteInput, directionalText]}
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
