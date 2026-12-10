// Line icons in the website's style (1.8 strokes, round caps). "start"/"end"
// chevrons follow the reading direction; the others never mirror.
import Svg, { Circle, Path, Rect } from "react-native-svg";
import { usePrefs } from "./prefs";

export type IconName = "clock" | "compass" | "calendar" | "gear" | "chevron-start" | "chevron-end" | "pin" | "search" | "check" | "sliders" | "bell";

export function Icon({ name, size = 24, color }: { name: IconName; size?: number; color?: string }) {
  const { rtl, colors } = usePrefs();
  const stroke = color ?? colors.textPrimary;
  const mirrored = (name === "chevron-start" && !rtl) || (name === "chevron-end" && rtl);
  const common = { stroke, strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, fill: "none" };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" accessible={false}>
      {name === "clock" && (
        <>
          <Circle cx={12} cy={12} r={8.5} {...common} />
          <Path d="M12 7.5V12l3 2" {...common} />
        </>
      )}
      {name === "compass" && (
        <>
          <Circle cx={12} cy={12} r={8.5} {...common} />
          <Path d="m15.5 8.5-2.2 4.8-4.8 2.2 2.2-4.8z" {...common} />
        </>
      )}
      {name === "calendar" && (
        <>
          <Rect x={4} y={5.5} width={16} height={14} rx={2.5} {...common} />
          <Path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" {...common} />
        </>
      )}
      {name === "gear" && (
        <>
          <Circle cx={12} cy={12} r={3} {...common} />
          <Path d="M12 3.5v2.2M12 18.3v2.2M3.5 12h2.2M18.3 12h2.2M6 6l1.6 1.6M16.4 16.4 18 18M6 18l1.6-1.6M16.4 7.6 18 6" {...common} />
        </>
      )}
      {(name === "chevron-start" || name === "chevron-end") && <Path d={mirrored ? "m15 6-6 6 6 6" : "m9 6 6 6-6 6"} {...common} />}
      {name === "pin" && (
        <>
          <Path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z" {...common} />
          <Circle cx={12} cy={10} r={2.3} {...common} />
        </>
      )}
      {name === "search" && (
        <>
          <Circle cx={10.5} cy={10.5} r={6.5} {...common} />
          <Path d="m15.5 15.5 5 5" {...common} />
        </>
      )}
      {name === "check" && <Path d="m5 12.5 4.5 4.5L19 7.5" {...common} />}
      {name === "bell" && <Path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15Zm4 2a2 2 0 0 0 4 0" {...common} />}
      {name === "sliders" && <Path d="M4 7h10M18 7h2M4 17h4M12 17h8M16 5v4M10 15v4" {...common} />}
    </Svg>
  );
}
