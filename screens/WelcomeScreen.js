import { useEffect, useRef } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, Text, View } from 'react-native';

import { useTheme } from '../theme';

export default function WelcomeScreen({ onNext }) {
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
      <View style={styles.content}>
        <Text
          ref={headingRef}
          style={[styles.arabicText, { color: colors.textPrimary }]}
          accessibilityRole="header"
          accessibilityLanguage="ar"
        >
          أهلاً بيك. ده أول تطبيق من تطوير المطور الصاعد عبد الرحمن طه.
        </Text>

        <Text
          style={[styles.englishText, { color: colors.textSecondary }]}
          accessibilityRole="text"
          accessibilityLanguage="en"
        >
          Welcome. This is the first app by the rising developer Abdelrahman Taha.
        </Text>
      </View>

      <Pressable
        onPress={onNext}
        accessibilityRole="button"
        accessibilityLabel="التالي"
        accessibilityHint="ينتقل إلى شاشة اختيار اللغة"
        accessibilityLanguage="ar"
        style={({ pressed }) => [
          styles.button,
          { backgroundColor: pressed ? colors.primaryPressed : colors.primary },
        ]}
      >
        <Text
          accessibilityElementsHidden={true}
          importantForAccessibility="no-hide-descendants"
          style={[styles.buttonTextAr, { color: colors.primaryText }]}
        >
          التالي
        </Text>
        <Text
          accessibilityElementsHidden={true}
          importantForAccessibility="no-hide-descendants"
          style={[styles.buttonTextEn, { color: colors.primaryText }]}
        >
          Next
        </Text>
      </Pressable>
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
  content: {
    flex: 1,
    justifyContent: 'center',
    gap: 24,
  },
  arabicText: {
    fontSize: 24,
    fontWeight: '700',
    lineHeight: 36,
    writingDirection: 'rtl',
    textAlign: 'right',
  },
  englishText: {
    fontSize: 18,
    fontWeight: '500',
    lineHeight: 28,
    writingDirection: 'ltr',
    textAlign: 'left',
  },
  button: {
    width: '100%',
    minHeight: 48,
    minWidth: 48,
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  buttonTextAr: {
    fontSize: 20,
    fontWeight: '700',
    writingDirection: 'rtl',
    textAlign: 'center',
  },
  buttonTextEn: {
    fontSize: 15,
    fontWeight: '500',
    writingDirection: 'ltr',
    textAlign: 'center',
  },
});
