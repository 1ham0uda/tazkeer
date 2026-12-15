// Calculation settings for prayer times, as on the website: method, Asr madhab,
// high-latitude rule, and following the phone's location.
import { markUsed } from "@/features/guide/store";
import { router } from "expo-router";
import { Switch, View } from "react-native";
import { countryDefault } from "@tazkeer/core/prayer/defaults";
import { highLatitudeKeys, methodKeys } from "@tazkeer/core/prayer/methods";
import { countryName } from "@/features/prayer/cities";
import { usePrayerPrefs } from "@/features/prayer/PrayerPrefs";
import { fill } from "@/lib/i18n";
import { usePrefs } from "@/lib/prefs";
import { Back, Button, Card, RadioRow, Screen, Txt, PageHeader } from "@/lib/ui";

export default function PrayerSettings() {
  const { prefs, update } = usePrayerPrefs();
  const { t, locale, colors } = usePrefs();
  const p = t.prayer;
  const loc = prefs.location;
  const defaults = countryDefault(loc?.countryCode);
  const country = loc ? countryName(loc.countryCode, locale) : "";

  return (
    <Screen>
      <Back />
      <PageHeader icon="sliders" title={p.settings} />

      <Card>
        <Txt size="large" accessibilityRole="header">{p.method}</Txt>
        <View accessibilityRole="radiogroup">
          <RadioRow
            label={loc ? fill(p.countryDefault, { country, method: p.methods[defaults.method] }) : p.methods[defaults.method]}
            selected={prefs.method === null}
            onPress={() => update({ ...prefs, method: null })}
          />
          {methodKeys.map((k) => (
            <RadioRow key={k} label={p.methods[k]} selected={prefs.method === k} onPress={() => {
              markUsed("prayer.mosque");
              update({ ...prefs, method: k });
            }} />
          ))}
        </View>
      </Card>

      <Card>
        <Txt size="large" accessibilityRole="header">{p.madhab}</Txt>
        <View accessibilityRole="radiogroup">
          <RadioRow label={`${p.madhabs.default}: ${p.madhabs[defaults.madhab]}`} selected={prefs.madhab === null} onPress={() => update({ ...prefs, madhab: null })} />
          <RadioRow label={p.madhabs.shafi} selected={prefs.madhab === "shafi"} onPress={() => update({ ...prefs, madhab: "shafi" })} />
          <RadioRow label={p.madhabs.hanafi} selected={prefs.madhab === "hanafi"} onPress={() => update({ ...prefs, madhab: "hanafi" })} />
        </View>
      </Card>

      <Card>
        <Txt size="large" accessibilityRole="header">{p.highLatitude}</Txt>
        <View accessibilityRole="radiogroup">
          {highLatitudeKeys.map((k) => (
            <RadioRow key={k} label={p.highLatitudes[k]} selected={prefs.highLatitude === k} onPress={() => update({ ...prefs, highLatitude: k })} />
          ))}
        </View>
      </Card>

      {loc?.source === "gps" && (
        <Card>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            <Txt style={{ flex: 1, fontWeight: "600" }}>{p.autoLocation}</Txt>
            <Switch
              accessibilityLabel={p.autoLocation}
              value={prefs.autoLocation}
              onValueChange={(v) => update({ ...prefs, autoLocation: v })}
              trackColor={{ true: colors.brandPrimary, false: colors.borderSubtle }}
              ios_backgroundColor={colors.borderSubtle}
            />
          </View>
          <Txt tone="secondary" size="small">{p.autoLocationHint}</Txt>
        </Card>
      )}

      <Button kind="link" label={p.reset} onPress={() => update({ ...prefs, method: null, madhab: null, highLatitude: "auto" })} />
    </Screen>
  );
}
