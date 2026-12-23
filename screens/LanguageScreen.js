import { useEffect, useRef } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, Text, View } from 'react-native';

import { useTheme } from '../theme';

export default function LanguageScreen({ onSelectLanguage }) {
  const headingRef = useRef(null);
  const { colors } = useTheme();

  useEffect(() => {
    const timer = setTimeout(() => {
      if (headingRef.current) {
        AccessibilityInfo.sendAccessibilityEvent(headingRef.current, 'focus');
      }
    }, 150);
    return () => clearTimeout(timer);
  }, []);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Text
          ref={headingRef}
          style={[styles.headingAr, { color: colors.textPrimary }]}
          accessibilityRole="header"
          accessibilityLanguage="ar"
        >
          اختر اللغة
        </Text>
        <Text
          style={[styles.headingEn, { color: colors.textSecondary }]}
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
            { backgroundColor: pressed ? colors.primaryPressed : colors.primary },
          ]}
        >
          <Text
            accessibilityElementsHidden={true}
            importantForAccessibility="no-hide-descendants"
            style={[styles.primaryButtonText, { color: colors.primaryText }]}
          >
            العربية
          </Text>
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
            {
              backgroundColor: pressed ? colors.secondaryPressed : colors.secondaryBackground,
              borderColor: colors.primary,
            },
          ]}
        >
          <Text
            accessibilityElementsHidden={true}
            importantForAccessibility="no-hide-descendants"
            style={[styles.secondaryButtonText, { color: colors.secondaryText }]}
          >
            English
          </Text>
        </Pressable>
      </View>

      <View style={styles.spacer} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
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
    writingDirection: 'rtl',
    textAlign: 'right',
  },
  headingEn: {
    fontSize: 22,
    fontWeight: '600',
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
  primaryButtonText: {
    fontSize: 22,
    fontWeight: '700',
    writingDirection: 'rtl',
    textAlign: 'center',
  },
  secondaryButton: {
    borderWidth: 2,
  },
  secondaryButtonText: {
    fontSize: 22,
    fontWeight: '700',
    writingDirection: 'ltr',
    textAlign: 'center',
  },
  spacer: {
    height: 24,
  },
});
