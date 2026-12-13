// An invitation to create an account, under "Your day" on the prayer screen,
// for people who are not signed in. The app works fully without an account;
// this only says what an account adds (sync to other phones and the website).
// "Not now" hides it for a month, so it never nags.
import { router } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useAccount } from "@/features/account/session";
import { Icon } from "@/lib/icons";
import { readText, writeText } from "@/lib/kv";
import { usePrefs } from "@/lib/prefs";
import { Button, Card, Txt } from "@/lib/ui";

const HIDDEN_UNTIL_KEY = "tazkeer.invite.hiddenUntil";
const HIDE_MS = 30 * 24 * 60 * 60_000;

export function AccountInvite() {
  const { t, colors } = usePrefs();
  const account = useAccount();
  const [hidden, setHidden] = useState(() => Date.now() < Number(readText(HIDDEN_UNTIL_KEY) ?? 0));
  if (account || hidden) return null;
  const v = t.app.invite;
  const later = () => {
    writeText(HIDDEN_UNTIL_KEY, String(Date.now() + HIDE_MS));
    setHidden(true);
  };
  return (
    <Card style={{ gap: 12 }}>
      <View style={styles.head}>
        <View style={StyleSheet.flatten([styles.icon, { backgroundColor: colors.bgSubtle }])}>
          <Icon name="user" size={22} color={colors.brandPrimary} />
        </View>
        <Txt size="large" style={{ fontWeight: "700", flex: 1 }}>
          {v.title}
        </Txt>
      </View>
      <Txt tone="secondary">{v.body}</Txt>
      <Button kind="primary" label={v.create} onPress={() => router.push({ pathname: "/account", params: { mode: "signup" } })} />
      <View style={styles.row}>
        <Button kind="link" label={v.login} onPress={() => router.push("/account")} />
        <Button kind="link" label={v.later} onPress={later} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", gap: 10 },
  icon: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
});
