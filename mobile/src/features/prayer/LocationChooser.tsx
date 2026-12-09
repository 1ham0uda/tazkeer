// Choose a place: the phone's location (permission asked only when the button
// is pressed, with the reason shown above it) or a city search that works
// offline. The search alternative is always available (AGENTS.md section 8).
import * as Location from "expo-location";
import { useMemo, useState } from "react";
import { Linking, Pressable, StyleSheet, TextInput, View } from "react-native";
import { searchCities, type City } from "@tazkeer/core/prayer/cities";
import type { SavedLocation } from "@tazkeer/core/prayer/prefs";
import { gpsLocation } from "@tazkeer/core/location/gps";
import { Icon } from "@/lib/icons";
import { usePrefs } from "@/lib/prefs";
import { Button, Card, Note, Txt } from "@/lib/ui";
import { cities, countryName } from "./cities";
import { deviceTimeZone } from "./PrayerPrefs";

type Problem = { text: string; settings?: boolean };

export function LocationChooser({ onChoose }: { onChoose: (l: SavedLocation) => void }) {
  const { t, locale, colors, rtl } = usePrefs();
  const p = t.prayer;
  const [query, setQuery] = useState("");
  const [locating, setLocating] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);
  const results = useMemo(() => (query.trim().length >= 2 ? searchCities(cities(), query) : []), [query]);

  function chooseCity(city: City) {
    onChoose({ source: "city", name: city.name, countryCode: city.countryCode, lat: city.lat, lon: city.lon, timeZone: city.timeZone });
  }

  async function useGps() {
    setProblem(null);
    setLocating(true);
    try {
      if (!(await Location.hasServicesEnabledAsync())) {
        setProblem({ text: t.app.servicesOff, settings: true });
        return;
      }
      let perm = await Location.getForegroundPermissionsAsync();
      if (perm.status !== "granted" && perm.canAskAgain) perm = await Location.requestForegroundPermissionsAsync();
      if (perm.status !== "granted") {
        setProblem(perm.canAskAgain ? { text: p.errors.denied } : { text: t.app.locationOff, settings: true });
        return;
      }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const loc = gpsLocation(cities(), pos.coords.latitude, pos.coords.longitude, deviceTimeZone());
      if (loc) onChoose(loc);
      else setProblem({ text: p.errors.unavailable });
    } catch {
      setProblem({ text: p.errors.unavailable });
    } finally {
      setLocating(false);
    }
  }

  return (
    <Card>
      <Txt size="large" accessibilityRole="header">{p.chooseHeading}</Txt>
      <Txt tone="secondary" size="small">{p.privacy}</Txt>
      <Button kind="primary" icon="pin" label={locating ? p.locating : p.useLocation} onPress={useGps} disabled={locating} />
      {problem && (
        <Note tone="warning">
          <Txt>{problem.text}</Txt>
          {problem.settings && <Button kind="link" label={t.app.openSettings} onPress={() => void Linking.openSettings()} />}
        </Note>
      )}
      <Txt style={styles.label}>{p.searchLabel}</Txt>
      <View style={StyleSheet.flatten([styles.search, { borderColor: colors.controlOutline, backgroundColor: colors.bgPage }])}>
        <Icon name="search" size={20} color={colors.textSecondary} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={p.searchPlaceholder}
          placeholderTextColor={colors.textSecondary}
          accessibilityLabel={p.searchLabel}
          accessibilityHint={p.searchHint}
          autoCorrect={false}
          autoCapitalize="none"
          returnKeyType="search"
          style={StyleSheet.flatten([styles.input, { color: colors.textPrimary, textAlign: rtl ? "right" : "left" }])}
        />
      </View>
      <Txt tone="secondary" size="small">{p.searchHint}</Txt>
      {query.trim().length >= 2 && results.length === 0 && <Txt tone="secondary">{p.noResults}</Txt>}
      {results.map((c) => (
        <Pressable
          key={`${c.name}-${c.lat}-${c.lon}`}
          accessibilityRole="button"
          onPress={() => chooseCity(c)}
          style={({ pressed }) => StyleSheet.flatten([styles.result, { borderColor: colors.borderSubtle, opacity: pressed ? 0.7 : 1 }])}
        >
          <Txt style={{ fontWeight: "600" }}>{c.name}</Txt>
          <Txt tone="secondary" size="small">{countryName(c.countryCode, locale)}</Txt>
        </Pressable>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  label: { fontWeight: "600", marginTop: 8 },
  search: { flexDirection: "row", alignItems: "center", gap: 8, borderWidth: 1.5, borderRadius: 12, paddingHorizontal: 12, minHeight: 48 },
  input: { flex: 1, fontSize: 17, paddingVertical: 10 },
  result: { borderBottomWidth: StyleSheet.hairlineWidth, paddingVertical: 10, minHeight: 48 },
});
