// The account on the phone (stage M4): log in, create an account or ask for a
// password link; signed in: sync status, name, password, reminder emails, log
// out, and deleting the account (required for apps that allow sign-up).
// An account is optional; everything works without one.
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Alert, Linking, Pressable, StyleSheet, Switch, TextInput, View, type TextInputProps } from "react-native";
import {
  changeName,
  changePassword,
  deleteAccount,
  fetchMe,
  requestReset,
  resendVerify,
  setReminders,
  signIn,
  signOut,
  signUp,
  type Me,
} from "@/features/account/actions";
import { useAccount, useExpired } from "@/features/account/session";
import { useDirty } from "@/features/sync/dirty";
import { syncNow, useSyncStatus } from "@/features/sync/engine";
import { fill } from "@/lib/i18n";
import { Icon } from "@/lib/icons";
import { usePrefs } from "@/lib/prefs";
import { SITE } from "@/lib/site";
import { Back, Button, Card, Choice, Note, Row, Screen, Txt, PageHeader } from "@/lib/ui";

type Mode = "login" | "signup" | "forgot";

export default function Account() {
  const account = useAccount();
  return <Screen>{account ? <SignedIn /> : <SignedOut />}</Screen>;
}

function Field(props: TextInputProps & { label: string }) {
  const { t, colors, rtl } = usePrefs();
  const { label, secureTextEntry, ...rest } = props;
  // Passwords get an eye that shows or hides what was typed; hidden each time the screen opens.
  const [shown, setShown] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      <Txt style={{ fontWeight: "600" }}>{label}</Txt>
      <View>
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor={colors.textSecondary}
          autoCorrect={false}
          {...(secureTextEntry ? { autoCapitalize: "none" as const, spellCheck: false } : {})}
          {...rest}
          secureTextEntry={secureTextEntry && !shown}
          style={StyleSheet.flatten([
            styles.input,
            { color: colors.textPrimary, borderColor: colors.controlOutline, backgroundColor: colors.bgSurface, textAlign: rtl ? "right" : "left" },
            secureTextEntry && { paddingEnd: 52 },
          ])}
        />
        {secureTextEntry && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={shown ? t.account.hidePassword : t.account.showPassword}
            onPress={() => setShown(!shown)}
            style={({ pressed }) => StyleSheet.flatten([styles.eye, { opacity: pressed ? 0.6 : 1 }])}
          >
            <Icon name={shown ? "eye-off" : "eye"} color={colors.textSecondary} />
          </Pressable>
        )}
      </View>
    </View>
  );
}

function SignedOut() {
  const { t, locale } = usePrefs();
  const a = t.account;
  const expired = useExpired();
  // Opened from the sign-up invitation with ?mode=signup.
  const { mode: asked } = useLocalSearchParams<{ mode?: string }>();
  const [mode, setMode] = useState<Mode>(asked === "signup" ? "signup" : "login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const message = (code: string) => (a.errors as Record<string, string>)[code] ?? a.errors.server;

  const submit = async () => {
    setErr(null);
    if (mode === "signup" && password !== confirm) return setErr(a.errors.mismatch);
    setBusy(true);
    const e =
      mode === "login"
        ? await signIn(email.trim(), password, locale)
        : mode === "signup"
          ? await signUp(name.trim(), email.trim(), password, locale)
          : await requestReset(email.trim(), locale);
    setBusy(false);
    if (e) return setErr(message(e));
    if (mode === "forgot") setSent(true);
  };

  return (
    <>
      <Back />
      <PageHeader icon="user" title={mode === "signup" ? a.signupTitle : mode === "forgot" ? a.forgotTitle : a.loginTitle} />
      {expired && <Note tone="warning">{t.app.account.expired}</Note>}
      <Txt tone="secondary">{mode === "signup" ? a.signupLead : mode === "forgot" ? a.forgotLead : a.loginLead}</Txt>
      <Row>
        <Choice label={a.logIn} selected={mode === "login"} onPress={() => setMode("login")} />
        <Choice label={a.createAccount} selected={mode === "signup"} onPress={() => setMode("signup")} />
      </Row>
      <Card>
        {mode === "signup" && <Field label={a.name} value={name} onChangeText={setName} autoComplete="name" textContentType="name" maxLength={80} />}
        <Field label={a.email} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" textContentType="emailAddress" maxLength={200} />
        {mode !== "forgot" && (
          <Field
            label={a.password}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoComplete={mode === "signup" ? "new-password" : "current-password"}
            textContentType={mode === "signup" ? "newPassword" : "password"}
            maxLength={200}
          />
        )}
        {mode === "signup" && (
          <>
            <Field label={a.confirmPassword} value={confirm} onChangeText={setConfirm} secureTextEntry autoComplete="new-password" textContentType="newPassword" maxLength={200} />
            <Txt tone="secondary" size="small">{a.passwordHint}</Txt>
          </>
        )}
        {err && <Note tone="warning">{err}</Note>}
        {sent && mode === "forgot" ? (
          <Note>{a.forgotSent}</Note>
        ) : (
          <Button kind="primary" label={mode === "signup" ? a.createAccount : mode === "forgot" ? a.sendLink : a.logIn} onPress={() => void submit()} disabled={busy || !email.trim()} />
        )}
        {mode === "login" && <Button kind="link" label={a.forgotLink} onPress={() => (setMode("forgot"), setSent(false), setErr(null))} />}
      </Card>
      <Txt tone="secondary" size="small">{t.app.account.syncWhat}</Txt>
      <Txt tone="secondary" size="small">{a.privacyNote}</Txt>
      <Button kind="link" label={a.privacyLink} onPress={() => void Linking.openURL(`${SITE}/${locale}/privacy`)} />
    </>
  );
}

function SignedIn() {
  const { t, locale } = usePrefs();
  const a = t.account;
  const p = t.app.account;
  const account = useAccount()!;
  const expired = useExpired();
  const status = useSyncStatus();
  const dirty = useDirty();
  const [me, setMe] = useState<Me | null>(null);
  const [name, setName] = useState(account.displayName);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [deletePw, setDeletePw] = useState("");
  const [notes, setNotes] = useState<Record<string, string>>({});
  const note = (k: string, v: string) => setNotes((n) => ({ ...n, [k]: v }));
  const message = (code: string) => (a.errors as Record<string, string>)[code] ?? a.errors.server;
  const time = new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit", day: "numeric", month: "short" });

  useEffect(() => {
    void fetchMe().then(setMe);
  }, []);

  const confirmDelete = () =>
    Alert.alert(p.deleteConfirm, undefined, [
      { text: p.cancel, style: "cancel" },
      {
        text: a.deleteButton,
        style: "destructive",
        onPress: async () => {
          const e = await deleteAccount(deletePw);
          if (e) note("delete", e === "invalid_credentials" ? a.wrongCurrent : message(e));
          else router.back();
        },
      },
    ]);

  return (
    <>
      <Back />
      <PageHeader icon="user" title={fill(a.greeting, { name: account.displayName })} lead={account.email} />
      {expired && <Note tone="warning">{p.expired}</Note>}
      {me && !me.verified && (
        <Card>
          <Txt>{a.verifyNotice}</Txt>
          {notes.verify ? <Txt tone="secondary">{notes.verify}</Txt> : <Button label={a.verifyResend} onPress={async () => note("verify", (await resendVerify(locale)) ? a.errors.mail_failed : a.verifySent)} />}
        </Card>
      )}

      <Card>
        <Txt size="large" accessibilityRole="header">{p.syncTitle}</Txt>
        <Txt tone="secondary" size="small">{p.syncWhat}</Txt>
        <Txt accessibilityLiveRegion="polite">
          {status.running ? p.syncing : dirty.length && status.offline ? p.waiting : status.lastOk ? fill(p.syncedAt, { time: time.format(status.lastOk) }) : ""}
        </Txt>
        <Button icon="reset" label={p.syncNow} onPress={() => void syncNow()} disabled={status.running} />
      </Card>

      <Card>
        <Txt size="large" accessibilityRole="header">{a.nameTitle}</Txt>
        <Field label={a.name} value={name} onChangeText={setName} maxLength={80} />
        <Button label={a.saveName} disabled={!name.trim() || name.trim() === account.displayName} onPress={async () => note("name", (e => (e ? message(e) : a.nameSaved))(await changeName(name.trim())))} />
        {notes.name && <Txt tone="secondary">{notes.name}</Txt>}
      </Card>

      <Card>
        <Txt size="large" accessibilityRole="header">{a.passwordTitle}</Txt>
        <Field label={a.currentPassword} value={current} onChangeText={setCurrent} secureTextEntry autoComplete="current-password" textContentType="password" />
        <Field label={a.newPassword} value={next} onChangeText={setNext} secureTextEntry autoComplete="new-password" textContentType="newPassword" />
        <Txt tone="secondary" size="small">{a.passwordRule}</Txt>
        <Button
          label={a.changePassword}
          disabled={!current || !next}
          onPress={async () => {
            const e = await changePassword(current, next);
            note("password", e ? (e === "invalid_credentials" ? a.wrongCurrent : message(e)) : a.passwordChanged);
            if (!e) (setCurrent(""), setNext(""));
          }}
        />
        {notes.password && <Txt tone="secondary">{notes.password}</Txt>}
      </Card>

      {me && (
        <Card>
          <View style={styles.switchRow}>
            <Txt style={{ flex: 1, fontWeight: "600" }}>{a.remindersLabel}</Txt>
            <Switch
              value={me.reminders}
              onValueChange={async (on) => {
                setMe({ ...me, reminders: on });
                const e = await setReminders(on);
                if (e) setMe({ ...me });
                note("reminders", e ? message(e) : on ? a.remindersOn : a.remindersOff);
              }}
            />
          </View>
          <Txt tone="secondary" size="small">{a.remindersHint}</Txt>
          {notes.reminders && <Txt tone="secondary">{notes.reminders}</Txt>}
        </Card>
      )}

      <Card>
        <Txt size="large" accessibilityRole="header">{a.messagesTitle}</Txt>
        {me && me.unreadReplies > 0 && <Txt>{fill(a.unreadReplies, { n: String(me.unreadReplies) })}</Txt>}
        <Txt tone="secondary" size="small">{p.messagesOnSite}</Txt>
        <Button kind="link" label={a.messagesLink} onPress={() => void Linking.openURL(`${SITE}/${locale}/account/messages`)} />
      </Card>

      <Button
        label={a.logOut}
        onPress={async () => {
          await signOut();
          router.back();
        }}
      />
      <Txt tone="secondary" size="small">{p.signOutNote}</Txt>

      <Card>
        <Txt size="large" accessibilityRole="header">{a.deleteTitle}</Txt>
        <Txt tone="secondary" size="small">{a.deleteExplain}</Txt>
        <Field label={a.password} value={deletePw} onChangeText={setDeletePw} secureTextEntry autoComplete="current-password" textContentType="password" />
        <Button label={a.deleteButton} disabled={!deletePw} onPress={confirmDelete} />
        {notes.delete && <Note tone="warning">{notes.delete}</Note>}
      </Card>
    </>
  );
}

const styles = StyleSheet.create({
  input: { borderWidth: 1.5, borderRadius: 12, minHeight: 48, paddingHorizontal: 14, fontSize: 17 },
  eye: { position: "absolute", end: 0, top: 0, bottom: 0, width: 50, alignItems: "center", justifyContent: "center" },
  switchRow: { flexDirection: "row", alignItems: "center", gap: 12 },
});
