import { useEffect, useRef } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, Text, View } from 'react-native';

export default function LanguageScreen({ onSelectLanguage }) {
  const headingRef = useRef(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (headingRef.current) {
        AccessibilityInfo.sendAccessibilityEvent(headingRef.current, 'focus');
      }
    }, 150);
    return () => clearTimeout(timer);
  }, []);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text
          ref={headingRef}
          style={styles.headingAr}
          accessibilityRole="header"
          accessibilityLanguage="ar"
        >
          اختر اللغة
        </Text>
        <Text
          style={styles.headingEn}
          accessibilityRole="header"
          accessibilityLanguage="en"
        >
          Choose your language
        </Text>
      </View>

      <View style={styles.actions}>
        <Pressable
          onPress={() => onSelectLanguage('ar')}
          accessibilityRole="button"
          accessibilityLabel="العربية"
          accessibilityHint="يختار اللغة العربية وينتقل إلى الشاشة الرئيسية"
          accessibilityLanguage="ar"
          style={({ pressed }) => [
            styles.button,
            styles.primaryButton,
            pressed && styles.primaryButtonPressed,
          ]}
        >
          <Text style={styles.primaryButtonText}>العربية</Text>
        </Pressable>

        <Pressable
          onPress={() => onSelectLanguage('en')}
          accessibilityRole="button"
          accessibilityLabel="English"
          accessibilityHint="Selects English and continues to the main screen"
          accessibilityLanguage="en"
          style={({ pressed }) => [
            styles.button,
            styles.secondaryButton,
            pressed && styles.secondaryButtonPressed,
          ]}
        >
          <Text style={styles.secondaryButtonText}>English</Text>
        </Pressable>
      </View>

      <View style={styles.spacer} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    paddingTop: 72,
    paddingBottom: 48,
    paddingHorizontal: 24,
    justifyContent: 'space-between',
  },
  header: {
    width: '100%',
    gap: 8,
  },
  headingAr: {
    fontSize: 32,
    fontWeight: '700',
    color: '#111827',
    writingDirection: 'rtl',
    textAlign: 'right',
  },
  headingEn: {
    fontSize: 22,
    fontWeight: '600',
    color: '#374151',
    writingDirection: 'ltr',
    textAlign: 'left',
  },
  actions: {
    width: '100%',
    gap: 16,
  },
  button: {
    width: '100%',
    minHeight: 48,
    minWidth: 48,
    paddingVertical: 18,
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
    fontSize: 22,
    fontWeight: '700',
    color: '#FFFFFF',
    writingDirection: 'rtl',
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
    fontSize: 22,
    fontWeight: '700',
    color: '#0F4C81',
    writingDirection: 'ltr',
    textAlign: 'center',
  },
  spacer: {
    height: 24,
  },
});
