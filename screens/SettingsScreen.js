import { useEffect, useRef } from 'react';
import { AccessibilityInfo, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useTheme } from '../theme';

const COPY = {
  ar: {
    heading: 'الإعدادات',
    back: 'رجوع',
    backHint: 'يرجع للشاشة الرئيسية',
    languageSection: 'اللغة',
    appearanceSection: 'المظهر',
    appearanceSystem: 'النظام',
    appearanceLight: 'فاتح',
    appearanceDark: 'داكن',
    languageChanged: 'تم تغيير اللغة إلى العربية',
    appearanceChanged: {
      system: 'تم تغيير المظهر إلى النظام',
      light: 'تم تغيير المظهر إلى فاتح',
      dark: 'تم تغيير المظهر إلى داكن',
    },
  },
  en: {
    heading: 'Settings',
    back: 'Back',
    backHint: 'Returns to the main screen',
    languageSection: 'Language',
    appearanceSection: 'Appearance',
    appearanceSystem: 'System',
    appearanceLight: 'Light',
    appearanceDark: 'Dark',
    languageChanged: 'Language changed to English',
    appearanceChanged: {
      system: 'Appearance changed to System',
      light: 'Appearance changed to Light',
      dark: 'Appearance changed to Dark',
    },
  },
};

const LANGUAGE_OPTIONS = [
  { value: 'ar', label: 'العربية', lang: 'ar' },
  { value: 'en', label: 'English', lang: 'en' },
];

export default function SettingsScreen({ navigation, language, onChangeLanguage, onBack }) {
  const headingRef = useRef(null);
  const { colors, preference, setPreference } = useTheme();

  const isRtl = language === 'ar';
  const t = COPY[isRtl ? 'ar' : 'en'];
  const directionalText = isRtl ? styles.textRtl : styles.textLtr;
  const rowDirection = isRtl ? styles.rowReverse : styles.rowNormal;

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

  const handleSelectLanguage = (nextLanguage) => {
    if (nextLanguage === language) {
      return;
    }
    onChangeLanguage(nextLanguage);
    AccessibilityInfo.announceForAccessibility(COPY[nextLanguage].languageChanged);
  };

  const handleSelectAppearance = (nextPreference) => {
    if (nextPreference === preference) {
      return;
    }
    setPreference(nextPreference);
    AccessibilityInfo.announceForAccessibility(t.appearanceChanged[nextPreference]);
  };

  const appearanceOptions = [
    { value: 'system', label: t.appearanceSystem },
    { value: 'light', label: t.appearanceLight },
    { value: 'dark', label: t.appearanceDark },
  ];

  return (
    <View
      style={[styles.flex, { backgroundColor: colors.background }]}
      collapsable={false}
      onAccessibilityEscape={onBack}
    >
      <ScrollView
        style={[styles.flex, { backgroundColor: colors.background }]}
        contentContainerStyle={styles.container}
      >
        <View style={styles.header}>
          <View style={[styles.topBar, rowDirection]}>
            <Pressable
              onPress={onBack}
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

        <View style={styles.section}>
          <Text
            style={[styles.sectionHeading, directionalText, { color: colors.textPrimary }]}
            accessibilityRole="header"
            accessibilityLanguage={language}
          >
            {t.languageSection}
          </Text>

          <View
            accessibilityRole="radiogroup"
            accessibilityLabel={t.languageSection}
            accessibilityLanguage={language}
            style={styles.radioGroup}
          >
            {LANGUAGE_OPTIONS.map((option) => {
              const selected = language === option.value;
              return (
                <Pressable
                  key={option.value}
                  onPress={() => handleSelectLanguage(option.value)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  accessibilityLabel={option.label}
                  accessibilityLanguage={option.lang}
                  style={({ pressed }) => [
                    styles.radioOption,
                    rowDirection,
                    {
                      backgroundColor: pressed
                        ? colors.secondaryPressed
                        : selected
                          ? colors.accentSurface
                          : colors.surface,
                      borderColor: selected ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <View
                    accessibilityElementsHidden={true}
                    importantForAccessibility="no-hide-descendants"
                    style={[
                      styles.radioOuter,
                      { borderColor: selected ? colors.primary : colors.textSecondary },
                    ]}
                  >
                    {selected ? (
                      <View
                        style={[styles.radioInner, { backgroundColor: colors.primary }]}
                      />
                    ) : null}
                  </View>
                  <Text
                    accessibilityElementsHidden={true}
                    importantForAccessibility="no-hide-descendants"
                    style={[
                      styles.radioLabel,
                      option.lang === 'ar' ? styles.textRtl : styles.textLtr,
                      { color: colors.textPrimary },
                    ]}
                  >
                    {option.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.section}>
          <Text
            style={[styles.sectionHeading, directionalText, { color: colors.textPrimary }]}
            accessibilityRole="header"
            accessibilityLanguage={language}
          >
            {t.appearanceSection}
          </Text>

          <View
            accessibilityRole="radiogroup"
            accessibilityLabel={t.appearanceSection}
            accessibilityLanguage={language}
            style={styles.radioGroup}
          >
            {appearanceOptions.map((option) => {
              const selected = preference === option.value;
              return (
                <Pressable
                  key={option.value}
                  onPress={() => handleSelectAppearance(option.value)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  accessibilityLabel={option.label}
                  accessibilityLanguage={language}
                  style={({ pressed }) => [
                    styles.radioOption,
                    rowDirection,
                    {
                      backgroundColor: pressed
                        ? colors.secondaryPressed
                        : selected
                          ? colors.accentSurface
                          : colors.surface,
                      borderColor: selected ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <View
                    accessibilityElementsHidden={true}
                    importantForAccessibility="no-hide-descendants"
                    style={[
                      styles.radioOuter,
                      { borderColor: selected ? colors.primary : colors.textSecondary },
                    ]}
                  >
                    {selected ? (
                      <View
                        style={[styles.radioInner, { backgroundColor: colors.primary }]}
                      />
                    ) : null}
                  </View>
                  <Text
                    accessibilityElementsHidden={true}
                    importantForAccessibility="no-hide-descendants"
                    style={[styles.radioLabel, directionalText, { color: colors.textPrimary }]}
                  >
                    {option.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={[styles.creditBlock, { borderTopColor: colors.border }]}>
          <Text
            style={[styles.creditText, styles.textRtl, { color: colors.textSecondary }]}
            accessibilityRole="text"
            accessibilityLanguage="ar"
          >
            هذا التطبيق الأول لعبد الرحمن طه
          </Text>
          <Text
            style={[styles.creditText, styles.textLtr, { color: colors.textSecondary }]}
            accessibilityRole="text"
            accessibilityLanguage="en"
          >
            This is the first app by Abdelrahman Taha.
          </Text>
        </View>
      </ScrollView>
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
    gap: 24,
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
  section: {
    width: '100%',
    gap: 12,
  },
  sectionHeading: {
    fontSize: 20,
    fontWeight: '700',
  },
  radioGroup: {
    width: '100%',
    gap: 10,
  },
  radioOption: {
    width: '100%',
    minHeight: 52,
    minWidth: 48,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    gap: 12,
  },
  radioOuter: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  radioLabel: {
    flex: 1,
    fontSize: 18,
    fontWeight: '600',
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
  creditBlock: {
    width: '100%',
    marginTop: 8,
    paddingTop: 20,
    borderTopWidth: 1,
    gap: 8,
  },
  creditText: {
    fontSize: 15,
    fontWeight: '500',
    lineHeight: 22,
  },
});
