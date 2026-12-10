// Qibla: bearing from packages/core (same as the website) and the phone's
// heading sensor through expo-location. The sensor runs only while this tab is
// open. Without a compass, the bearing in degrees and a north-up diagram remain.
import * as Location from "expo-location";
import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { Linking, Platform, StyleSheet } from "react-native";
import { angleDelta, compassPoint, distanceToKaabaKm, qiblaBearing } from "@tazkeer/core/qibla/qibla";
import { countryName } from "@/features/prayer/cities";
import { LocationChooser } from "@/features/prayer/LocationChooser";
import { usePrayerPrefs } from "@/features/prayer/PrayerPrefs";
import { Dial } from "@/features/qibla/Dial";
import { Icon } from "@/lib/icons";
import { fill } from "@/lib/i18n";
import { usePrefs } from "@/lib/prefs";
import { Back, Button, Card, Note, Screen, Txt } from "@/lib/ui";

type State = "checking" | "needs-permission" | "starting" | "on" | "unavailable" | "denied" | "blocked";
const FACING_TOLERANCE = 5;

export default function Qibla() {
  const { prefs, update } = usePrayerPrefs();
  const { t, locale } = usePrefs();
  const loc = prefs.location;
  if (!loc)
    return (
      <Screen>
        <Back />
        <Txt size="title" accessibilityRole="header">{t.qibla.title}</Txt>
        <LocationChooser onChoose={(location) => update({ ...prefs, location })} />
      </Screen>
    );
  return (
    <QiblaView
      key={`${loc.lat},${loc.lon}`}
      lat={loc.lat}
      lon={loc.lon}
      place={loc.source === "gps" ? fill(t.prayer.nearLabel, { city: loc.name }) : loc.name}
      country={countryName(loc.countryCode, locale)}
      onChange={() => update({ ...prefs, location: null })}
    />
  );
}

/** Smooths a jittery heading along the shortest way round the circle. */
const smooth = (prev: number | null, next: number) => (prev === null ? next : (((prev + angleDelta(next, prev) * 0.25) % 360) + 360) % 360);

function QiblaView({ lat, lon, place, country, onChange }: { lat: number; lon: number; place: string; country: string; onChange: () => void }) {
  const { t, locale, colors } = usePrefs();
  const q = t.qibla;
  const bearing = qiblaBearing(lat, lon);
  const km = distanceToKaabaKm(lat, lon);
  const deg = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const whole = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
  const [state, setState] = useState<State>("checking");
  const [heading, setHeading] = useState<number | null>(null);
  const [lowAccuracy, setLowAccuracy] = useState(false);
  const sub = useRef<Location.LocationSubscription | null>(null);

  const stop = useCallback(() => {
    sub.current?.remove();
    sub.current = null;
  }, []);

  const listen = useCallback(async () => {
    setState("starting");
    let got = false;
    try {
      sub.current = await Location.watchHeadingAsync((h) => {
        const value = h.trueHeading >= 0 ? h.trueHeading : h.magHeading;
        if (!(value >= 0)) return;
        got = true;
        setHeading((prev) => smooth(prev, value));
        setLowAccuracy(Platform.OS === "android" ? h.accuracy <= 1 : h.accuracy < 0 || h.accuracy > 25);
        setState("on");
      });
    } catch {
      setState("unavailable");
      return;
    }
    setTimeout(() => {
      if (!got) {
        stop();
        setState("unavailable");
      }
    }, 4000);
  }, [stop]);

  // Start when the tab is shown (only if permission was already given), stop when it is left.
  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      Location.getForegroundPermissionsAsync()
        .then((perm) => {
          if (cancelled) return;
          if (perm.status === "granted") void listen();
          else setState(perm.canAskAgain ? "needs-permission" : "blocked");
        })
        .catch(() => !cancelled && setState("unavailable"));
      return () => {
        cancelled = true;
        stop();
      };
    }, [listen, stop]),
  );

  async function requestAndListen() {
    try {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (perm.status === "granted") void listen();
      else setState(perm.canAskAgain ? "denied" : "blocked");
    } catch {
      setState("denied");
    }
  }

  const live = state === "on" && heading !== null;
  const isStatic = state === "unavailable" || state === "denied" || state === "blocked";
  const delta = live ? angleDelta(bearing, heading) : 0;
  const facing = live && Math.abs(delta) <= FACING_TOLERANCE;
  const dialLabel = fill(q.dialLabel, { deg: deg.format(bearing) });

  return (
    <Screen>
      <Back />
      <Card>
        <Txt size="large">
          {place}
          <Txt tone="secondary">{(locale === "ar" ? "، " : ", ") + country}</Txt>
        </Txt>
        <Button label={t.prayer.change} icon="pin" onPress={onChange} />
      </Card>

      <Card style={{ alignItems: "center" }}>
        {state === "needs-permission" && (
          <>
            <Icon name="compass" size={56} />
            <Txt style={styles.center}>{q.needPermission}</Txt>
            <Button kind="primary" label={q.compassActivate} onPress={requestAndListen} />
          </>
        )}
        {(state === "checking" || state === "starting") && (
          <>
            <Icon name="compass" size={56} />
            <Txt style={styles.center} accessibilityLiveRegion="polite">{q.starting}</Txt>
          </>
        )}
        {live && (
          <>
            <Dial bearing={bearing} heading={heading} labels={q.cardinals} label={dialLabel} facing={facing} />
            <Txt size="large" style={StyleSheet.flatten([styles.center, facing && { color: colors.success }])} accessibilityLiveRegion="polite">
              {facing ? q.facing : fill(q.turn, { deg: whole.format(Math.abs(delta)), dir: delta > 0 ? q.right : q.left })}
            </Txt>
            {lowAccuracy && <Note tone="warning"><Txt>{t.app.calibrate}</Txt></Note>}
            <Txt tone="secondary" size="small" style={styles.center}>{q.compassHint}</Txt>
          </>
        )}
        {isStatic && (
          <>
            {state === "unavailable" && <Note tone="warning"><Txt>{q.compassUnavailable}</Txt></Note>}
            {state === "denied" && <Note tone="warning"><Txt>{q.compassDenied}</Txt></Note>}
            {state === "blocked" && (
              <Note tone="warning">
                <Txt>{q.compassDenied}</Txt>
                <Button kind="link" label={t.app.openSettings} onPress={() => void Linking.openSettings()} />
              </Note>
            )}
            <Txt tone="secondary" size="small" style={styles.center}>{q.staticCaption}</Txt>
            <Dial bearing={bearing} heading={0} labels={q.cardinals} label={dialLabel} isStatic />
          </>
        )}
        {(live || isStatic) && (
          <>
            <Txt size="title" style={styles.center}>{fill(q.bearing, { deg: deg.format(bearing) })}</Txt>
            <Txt tone="secondary" style={styles.center}>{fill(q.direction, { point: q.points[compassPoint(bearing)] })}</Txt>
          </>
        )}
      </Card>

      {isStatic && (
        <Card>
          <Txt>{fill(q.manual, { deg: deg.format(bearing) })}</Txt>
        </Card>
      )}
      <Txt tone="secondary">{fill(q.distance, { km: whole.format(km) })}</Txt>
      <Txt tone="secondary" size="small">
        {q.accuracy}
        {"\n"}
        {q.method}
      </Txt>
    </Screen>
  );
}

const styles = StyleSheet.create({ center: { textAlign: "center" } });
