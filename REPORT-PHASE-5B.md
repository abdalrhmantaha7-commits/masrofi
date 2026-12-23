# Phase 5B Report - masrofi
- Navigation before/now: previously no navigator (a plain screen state switch in App.js); now @react-navigation/native + @react-navigation/native-stack mounted only after onboarding (Welcome and Language remain outside the stack, and dev reset unmounts the navigator).
- Packages installed: @react-navigation/native (^7.5.5), @react-navigation/native-stack (^7.22.0), react-native-screens (~4.31.0), react-native-safe-area-context (~5.11.1) via: npx expo install @react-navigation/native @react-navigation/native-stack react-native-screens react-native-safe-area-context
- Files changed: package.json, package-lock.json, App.js, screens/MainScreen.js, screens/BudgetScreen.js, screens/RecordTransactionScreen.js, screens/HistoryScreen.js. Created: REPORT-PHASE-5B.md.
- BudgetScreen reading order: Back ("رجوع"/"Back", hint "يرجع للشاشة الرئيسية"/"Returns to the main screen", top-right in AR via row-reverse) -> Heading ("إعداد الميزانية"/"تعديل الميزانية") -> [Change-mode instruction] -> Monthly budget field -> [Error] -> Confirm ("حفظ"/"تم") (bottom Back deleted).
- RecordTransactionScreen reading order: Back ("رجوع"/"Back", top-right in AR) -> Heading ("تسجيل معاملة"/"Record transaction") -> Amount field -> Note field -> [Error] -> Save ("حفظ"/"Save") (nothing after Save; bottom Back deleted).
- HistoryScreen reading order: Back ("رجوع"/"Back", top-right in AR) -> Heading ("سجل المعاملات"/"Transaction history") -> Month nav row (Previous month, Month label, Next month) -> Month total -> Comparison -> Transactions list / empty text (bottom Back deleted).
- Focus behavior: opening Budget, Record, or History moves VoiceOver focus to its heading after native transitionEnd (not Back); closing any of the three back to Main (via Back, Save/Done, or system back gesture) refreshes Main on focus and moves VoiceOver focus to the budget summary block.
- Header configuration kept: headerShown: false with default push presentation and default gestureEnabled, top Pressable Back button (48x48 min target), plus core RN View onAccessibilityEscape={handleBack} with collapsable={false} on the 3 pushed screens so iOS VoiceOver Escape/Back triggers navigation.goBack() alongside native interactivePopGestureRecognizer.
- Back gesture check: physical iPhone VoiceOver testing could not be run from this Windows workspace, so neither headerShown: false nor headerShown: true was tested live on hardware; inspecting react-native-screens 4.31.0 and RN 0.88.2 Fabric confirmed interactivePopGestureRecognizer stays active with headerShown: false while RNSScreen does not override accessibilityPerformEscape, which View onAccessibilityEscape bridges natively without faking touch gestures.
- Risks / breakage: nothing broken (onboarding, dev reset unmounting navigator, 80% alert, new-month carry-over, AppState sync, and summary updates intact; iOS and Android Metro bundles succeed with 0 warnings); unverified risk to confirm in OWNER TEST is whether the owner's custom iOS VoiceOver two-finger right-swipe triggers onAccessibilityEscape with headerShown: false (if his iOS version requires a visible UINavigationBar for that custom gesture, switch the 3 screens to headerShown: true with matching title and headerBackTitle "رجوع" and remove the in-screen Back row).

OWNER TEST
1. From the main screen (with Arabic active and a budget set, e.g. 3000), double-tap "تسجيل معاملة".
   You feel/hear the native iOS push transition slide the screen in, and VoiceOver lands directly on the heading: "تسجيل معاملة، عنوان".
2. Swipe left once from the heading.
   VoiceOver lands on the top-right Back control and reads: "رجوع، زر. يرجع للشاشة الرئيسية".
3. Swipe right step by step through the rest of the screen.
   VoiceOver reads in order: "تسجيل معاملة، عنوان" -> "المبلغ، حقل نص... أدخل مبلغ المعاملة بالأرقام" -> "ملاحظة، حقل نص... أدخل ملاحظة اختيارية للمعاملة" -> "حفظ، زر. يحفظ المعاملة ويعود إلى الشاشة الرئيسية". Swiping right once more plays the boundary bonk sound (nothing exists after "حفظ").
4. From anywhere on the record-transaction screen, perform the two-finger swipe toward the right edge.
   You feel/hear the native iOS pop transition slide the screen away, and VoiceOver lands on the main screen's budget summary block reading "الميزانية: 3000 جنيه. الباقي: ...".
5. Open "تسجيل معاملة" again, enter 200 with note "قهوة", and double-tap "حفظ".
   The screen closes with the native pop transition, focus lands on the budget summary block, and VoiceOver immediately reads the updated remaining and "آخر معاملة: 200 جنيه - قهوة".
6. Double-tap "تعديل الميزانية" (or "إعداد ميزانية" if no budget is set).
   Native push transition plays and VoiceOver lands on the heading: "تعديل الميزانية، عنوان" (or "إعداد الميزانية، عنوان").
7. Swipe left once to hear "رجوع، زر. يرجع للشاشة الرئيسية" at the top right, then swipe right through the rest of the screen.
   VoiceOver reads: heading -> "اكتب المبلغ الجديد للميزانية" (in change mode) -> "الميزانية الشهرية، حقل نص، 3000. أدخل إجمالي الميزانية المخصصة لهذا الشهر بالأرقام" -> "تم، زر. يحفظ الميزانية الجديدة ويعود إلى الشاشة الرئيسية" (or "حفظ" in set mode). Swiping right past "تم" plays the boundary bonk sound (nothing after confirm).
8. Perform the two-finger swipe toward the right edge on the budget screen.
   Native pop transition closes the screen without saving, and focus lands on the main screen's summary block still reading "الميزانية: 3000 جنيه...".
9. Open "تعديل الميزانية" again, change 3000 to 4000, and double-tap "تم".
   Native pop transition closes the screen, focus lands on the summary block, and VoiceOver immediately reads "الميزانية: 4000 جنيه. الباقي: 3800 جنيه. آخر معاملة: 200 جنيه - قهوة".
10. Double-tap "سجل المعاملات".
    Native push transition plays and VoiceOver lands on the heading: "سجل المعاملات، عنوان".
11. Swipe left once to hear "رجوع، زر. يرجع للشاشة الرئيسية" at the top right, then swipe right through the screen.
    VoiceOver reads in order: "سجل المعاملات، عنوان" -> month row right after heading and above total ("الشهر السابق، زر" -> "<الشهر الحالي> <السنة>" -> "الشهر التالي، زر، غير نشط") -> "إجمالي الشهر: 200 جنيه" -> comparison box ("مفيش بيانات للشهر اللي فات" or last-month comparison) -> transaction row ("200 جنيه، قهوة، ..."). Swiping right past the last transaction plays the boundary bonk sound (nothing after the list).
12. Perform the two-finger swipe toward the right edge on the history screen (and optionally also test tapping the top-right "رجوع" button on any of the three screens).
    Native pop transition closes the screen and focus lands on the main screen's budget summary block reading "الميزانية: 4000 جنيه. الباقي: 3800 جنيه. آخر معاملة: 200 جنيه - قهوة".
