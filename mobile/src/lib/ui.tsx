// Building blocks that follow the chosen language direction and theme.
// The root layout sets style.direction, so switching Arabic/English applies at
// once without restarting the app. Styles are passed as single objects.
import { Children, isValidElement, type ReactNode, type RefObject } from "react";
import { Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type ScrollViewInstance, type StyleProp, type TextProps, type TextStyle, type ViewStyle } from "react-native";
import { router, useSegments } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { HelpButton } from "@/features/guide/HelpButton";
import { Icon, type IconName } from "./icons";
import { usePrefs } from "./prefs";

/**
 * Some phones keep the camera at a side, not the top: the foldable iPhone
 * reports it on the right. Only the bars and page titles keep clear of it
 * (their buttons would sit under the camera); pages, backgrounds and the
 * tab bar still use the whole width.
 */
export function useSideInsets(): { paddingLeft: number; paddingRight: number } {
  const insets = useSafeAreaInsets();
  return { paddingLeft: insets.left, paddingRight: insets.right };
}

export function Screen({ children, edgeTop = true, scrollRef }: { children: ReactNode; edgeTop?: boolean; scrollRef?: RefObject<ScrollViewInstance | null> }) {
  const { colors } = usePrefs();
  const insets = useSafeAreaInsets();
  // A <Back /> placed first becomes a fixed bar above the scrolling content.
  const items = Children.toArray(children);
  const bar = isValidElement(items[0]) && items[0].type === Back;
  const content = bar ? items.slice(1) : items;
  return (
    <View style={{ flex: 1, backgroundColor: colors.bgPage }}>
      {bar && (
        <View style={StyleSheet.flatten([styles.topBar, { paddingTop: insets.top + 6, paddingLeft: 14 + insets.left, paddingRight: 14 + insets.right, backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle }])}>
          <BackPill />
          <View style={{ flex: 1 }} />
          <HelpButton />
        </View>
      )}
      <ScrollView
        ref={scrollRef}
        style={{ flex: 1 }}
        contentContainerStyle={StyleSheet.flatten([styles.screen, { paddingTop: (edgeTop && !bar ? insets.top : 0) + 16 }])}
        keyboardShouldPersistTaps="handled"
      >
        {content}
      </ScrollView>
    </View>
  );
}

type Tone = "primary" | "secondary";
type Size = "small" | "body" | "large" | "title" | "hero";
const sizes: Record<Size, TextStyle> = {
  small: { fontSize: 14, lineHeight: 21 },
  body: { fontSize: 17, lineHeight: 26 },
  large: { fontSize: 20, lineHeight: 30, fontWeight: "600" },
  title: { fontSize: 28, lineHeight: 38, fontWeight: "700" },
  hero: { fontSize: 40, lineHeight: 50, fontWeight: "700" },
};

export function Txt({ tone = "primary", size = "body", style, ...rest }: TextProps & { tone?: Tone; size?: Size }) {
  const { rtl, colors } = usePrefs();
  return (
    <Text
      {...rest}
      style={StyleSheet.flatten([
        // Under an RTL parent React Native mirrors "left" to the right edge,
        // so "left" means "start of the line" in both languages.
        { color: tone === "primary" ? colors.textPrimary : colors.textSecondary, textAlign: "left", writingDirection: rtl ? "rtl" : "ltr" },
        sizes[size],
        style,
      ])}
    />
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { colors } = usePrefs();
  return <View style={StyleSheet.flatten([styles.card, { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle }, style])}>{children}</View>;
}

export function Button({ label, onPress, kind = "secondary", icon, disabled }: { label: string; onPress: () => void; kind?: "primary" | "secondary" | "link"; icon?: IconName; disabled?: boolean }) {
  const { colors } = usePrefs();
  const fg = kind === "primary" ? colors.onPrimary : colors.link;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) =>
        StyleSheet.flatten([
          kind === "link" ? styles.link : styles.button,
          kind === "primary" && { backgroundColor: colors.brandPrimary },
          kind === "secondary" && { borderColor: colors.controlOutline, borderWidth: 1.5 },
          (pressed || disabled) && { opacity: disabled ? 0.5 : 0.75 },
        ])
      }
    >
      {icon && <Icon name={icon} size={20} color={fg} />}
      <Text style={{ color: fg, fontSize: 16, fontWeight: "600", textDecorationLine: "none" }}>{label}</Text>
    </Pressable>
  );
}

export function IconButton({ icon, label, onPress, disabled }: { icon: IconName; label: string; onPress: () => void; disabled?: boolean }) {
  const { colors } = usePrefs();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => StyleSheet.flatten([styles.iconButton, { borderColor: colors.borderSubtle, opacity: disabled ? 0.35 : pressed ? 0.7 : 1 }])}
    >
      <Icon name={icon} size={22} />
    </Pressable>
  );
}

export function Choice({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  const { colors } = usePrefs();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={StyleSheet.flatten([
        styles.choice,
        { borderColor: selected ? colors.controlOutline : colors.borderSubtle, backgroundColor: selected ? colors.brandPrimary : "transparent" },
      ])}
    >
      <Text style={{ color: selected ? colors.onPrimary : colors.textPrimary, fontSize: 16, fontWeight: "600" }}>{label}</Text>
    </Pressable>
  );
}

/** Full-width option in a list, with a tick when selected. */
export function RadioRow({ label, hint, selected, onPress }: { label: string; hint?: string; selected: boolean; onPress: () => void }) {
  const { colors } = usePrefs();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => StyleSheet.flatten([styles.radioRow, { borderColor: colors.borderSubtle, opacity: pressed ? 0.7 : 1 }])}
    >
      <View style={{ flex: 1 }}>
        <Txt style={{ fontWeight: selected ? "700" : "400" }}>{label}</Txt>
        {hint ? <Txt tone="secondary" size="small">{hint}</Txt> : null}
      </View>
      <View style={{ width: 24 }}>{selected && <Icon name="check" color={colors.controlOutline} />}</View>
    </Pressable>
  );
}

export function Row({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={StyleSheet.flatten([styles.row, style])}>{children}</View>;
}

export function Note({ children, tone = "info" }: { children: ReactNode; tone?: "info" | "warning" }) {
  const { colors } = usePrefs();
  return (
    <View accessibilityRole="alert" style={StyleSheet.flatten([styles.note, { backgroundColor: tone === "warning" ? colors.warningBg : colors.bgSubtle }])}>
      {children}
    </View>
  );
}

/** Back to the previous screen. First in a <Screen>, it becomes the fixed top bar. */
export function Back() {
  return <BackPill />;
}

function BackPill() {
  const { t, colors } = usePrefs();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t.app.back}
      onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))}
      hitSlop={8}
      style={({ pressed }) => StyleSheet.flatten([styles.backPill, { backgroundColor: colors.bgSubtle, opacity: pressed ? 0.7 : 1 }])}
    >
      <Icon name="chevron-start" size={22} color={colors.textPrimary} />
      <Text style={{ color: colors.textPrimary, fontSize: 16, fontWeight: "600" }}>{t.app.back}</Text>
    </Pressable>
  );
}

/**
 * Style for Arabic source text (Quran, adhkar, names): right-to-left and
 * right-aligned in both app languages. Under an RTL parent "left" is the right edge.
 */
export function useArabicStyle(): TextStyle {
  const { rtl } = usePrefs();
  return { writingDirection: "rtl", textAlign: rtl ? "left" : "right" };
}

/** A tappable row in a list, with an optional icon and a trailing chevron. */
export function ListRow({ title, subtitle, onPress, icon, trailing, first, number }: { title: ReactNode; subtitle?: ReactNode; onPress: () => void; icon?: IconName; trailing?: ReactNode; first?: boolean; number?: string }) {
  const { colors } = usePrefs();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => StyleSheet.flatten([styles.listRow, { borderTopWidth: first ? 0 : StyleSheet.hairlineWidth, borderColor: colors.borderSubtle, opacity: pressed ? 0.7 : 1 }])}
    >
      {icon && <Icon name={icon} size={24} color={colors.brandAccent} />}
      {number !== undefined && (
        <View style={StyleSheet.flatten([styles.numberBadge, { borderColor: colors.brandAccent }])}>
          <Text style={{ color: colors.textPrimary, fontSize: 13, fontWeight: "600" }}>{number}</Text>
        </View>
      )}
      <View style={{ flex: 1, gap: 2 }}>
        {typeof title === "string" ? <Txt style={{ fontWeight: "600" }}>{title}</Txt> : title}
        {typeof subtitle === "string" ? <Txt tone="secondary" size="small">{subtitle}</Txt> : subtitle}
      </View>
      {trailing}
      <Icon name="chevron-end" size={18} color={colors.textSecondary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: "row", alignItems: "center", paddingHorizontal: 14, paddingBottom: 8, borderBottomWidth: StyleSheet.hairlineWidth },
  backPill: { flexDirection: "row", alignItems: "center", gap: 2, alignSelf: "flex-start", minHeight: 40, paddingStart: 6, paddingEnd: 14, borderRadius: 999 },
  numberBadge: { width: 34, height: 34, borderRadius: 17, borderWidth: 1.5, alignItems: "center", justifyContent: "center" },
  pageAccent: { width: 36, height: 3, borderRadius: 2, marginTop: 2 },
  pageIcon: { width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center" },
  searchField: { flexDirection: "row", alignItems: "center", gap: 8, borderWidth: 1.5, borderRadius: 12, paddingHorizontal: 12 },
  listRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12, minHeight: 52 },
  screen: { paddingHorizontal: 20, paddingBottom: 32, gap: 16 },
  card: { borderWidth: 1, borderRadius: 14, padding: 16, gap: 8 },
  button: { flexDirection: "row", gap: 8, alignItems: "center", justifyContent: "center", borderRadius: 999, minHeight: 48, paddingHorizontal: 20 },
  link: { flexDirection: "row", gap: 6, alignItems: "center", minHeight: 44, alignSelf: "flex-start" },
  iconButton: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  choice: { borderWidth: 1.5, borderRadius: 999, paddingVertical: 10, paddingHorizontal: 18, minHeight: 44, justifyContent: "center" },
  radioRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, minHeight: 48 },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 10, alignItems: "center" },
  note: { borderRadius: 12, padding: 14, gap: 8 },
});

/**
 * The top of a page: a small icon beside the title, a short description and a
 * short accent line under it. Light, so the page content stays first.
 */
export function PageHeader({ icon, title, lead, children, trailing }: { icon?: IconName; title: ReactNode; lead?: ReactNode; children?: ReactNode; trailing?: ReactNode }) {
  const { colors } = usePrefs();
  const side = useSideInsets();
  // Other screens have the "?" in the bar with the back button.
  const inTabs = useSegments()[0] === "(tabs)";
  // With the camera at the side, the status bar sits beside the title and
  // reaches a little below it: leave that room before the page's content.
  const below = side.paddingLeft || side.paddingRight ? 22 : 0;
  return (
    <View style={{ gap: 6, ...side, paddingBottom: below }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
        {icon && (
          <View style={StyleSheet.flatten([styles.pageIcon, { backgroundColor: colors.bgSubtle }])}>
            <Icon name={icon} size={20} color={colors.brandPrimary} />
          </View>
        )}
        <View style={{ flex: 1 }}>
          {typeof title === "string" ? (
            <Txt accessibilityRole="header" style={{ fontSize: 24, lineHeight: 34, fontWeight: "700" }}>
              {title}
            </Txt>
          ) : (
            title
          )}
        </View>
        {inTabs && <HelpButton />}
        {trailing}
      </View>
      {typeof lead === "string" ? (
        <Txt tone="secondary" size="small">
          {lead}
        </Txt>
      ) : (
        lead
      )}
      <View style={StyleSheet.flatten([styles.pageAccent, { backgroundColor: colors.brandAccent }])} />
      {children}
    </View>
  );
}

/** A search box with an icon, in the reading direction. */
export function SearchField({ value, onChange, placeholder, label }: { value: string; onChange: (v: string) => void; placeholder: string; label: string }) {
  const { colors, rtl } = usePrefs();
  return (
    <View style={StyleSheet.flatten([styles.searchField, { borderColor: colors.controlOutline, backgroundColor: colors.bgSurface }])}>
      <Icon name="search" size={20} color={colors.textSecondary} />
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={colors.textSecondary}
        accessibilityLabel={label}
        autoCorrect={false}
        clearButtonMode="while-editing"
        returnKeyType="search"
        style={{ flex: 1, fontSize: 17, color: colors.textPrimary, textAlign: rtl ? "right" : "left", minHeight: 48 }}
      />
    </View>
  );
}

/** Small secondary text with one link in place of `token`. */
export function LinkedText({ template, token, label, url }: { template: string; token: string; label: string; url: string }) {
  const { colors } = usePrefs();
  const [before, after] = template.split(token);
  return (
    <Txt tone="secondary" size="small">
      {before}
      <Text style={{ color: colors.link, textDecorationLine: "underline" }} onPress={() => void Linking.openURL(url)} accessibilityRole="link">{label}</Text>
      {after}
    </Txt>
  );
}
