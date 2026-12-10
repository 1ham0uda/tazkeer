// The round play/pause button of the app's player bar, for the adhan.
import { Pressable } from "react-native";
import { Icon } from "@/lib/icons";
import { usePrefs } from "@/lib/prefs";

export function PlayButton({ playing, label, onPress, size = 46 }: { playing: boolean; label: string; onPress: () => void; size?: number }) {
  const { colors } = usePrefs();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: playing }}
      hitSlop={6}
      onPress={onPress}
      style={({ pressed }) => ({ width: size, height: size, borderRadius: size / 2, alignItems: "center", justifyContent: "center", backgroundColor: colors.brandPrimary, opacity: pressed ? 0.8 : 1 })}
    >
      <Icon name={playing ? "pause" : "play"} size={Math.round(size * 0.5)} color={colors.onPrimary} />
    </Pressable>
  );
}
