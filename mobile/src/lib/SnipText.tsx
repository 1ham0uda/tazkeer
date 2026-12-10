import type { Snip } from "@tazkeer/core/search/sections";
import { Text, type StyleProp, type TextStyle } from "react-native";
import { usePrefs } from "./prefs";

/** A verbatim excerpt with the matched word highlighted. */
export function SnipText({ snip, style }: { snip: Snip; style: StyleProp<TextStyle> }) {
  const { colors } = usePrefs();
  return (
    <Text style={style}>
      {snip.cutStart ? "… " : ""}
      {snip.hl ? (
        <>
          {snip.text.slice(0, snip.hl[0])}
          <Text style={{ backgroundColor: colors.brandAccent + "55" }}>{snip.text.slice(snip.hl[0], snip.hl[1])}</Text>
          {snip.text.slice(snip.hl[1])}
        </>
      ) : (
        snip.text
      )}
      {snip.cutEnd ? " …" : ""}
    </Text>
  );
}

