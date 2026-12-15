// Line icons in the website's style (1.8 strokes, round caps). "start"/"end"
// chevrons follow the reading direction; the others never mirror.
import Svg, { Circle, Path, Rect } from "react-native-svg";
import { usePrefs } from "./prefs";

export type IconName = "clock" | "compass" | "calendar" | "gear" | "chevron-start" | "chevron-end" | "pin" | "search" | "check" | "sliders" | "bell" | "book" | "sun" | "moon" | "bookmark" | "grid" | "beads" | "reset" | "plus" | "minus" | "star" | "info" | "close" | "user" | "play" | "pause" | "skip-next" | "skip-prev" | "headphones" | "download" | "prayer" | "sunrise" | "sleep" | "eye" | "eye-off" | "help";

export function Icon({ name, size = 24, color }: { name: IconName; size?: number; color?: string }) {
  const { rtl, colors } = usePrefs();
  const stroke = color ?? colors.textPrimary;
  const mirrored = (name === "chevron-start" && !rtl) || (name === "chevron-end" && rtl);
  const common = { stroke, strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, fill: "none" };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" accessible={false}>
      {/* Media controls keep their usual orientation in both directions. */}
      {name === "play" && <Path d="M7.5 5.5v13l11-6.5-11-6.5Z" {...common} />}
      {name === "pause" && <Path d="M8.5 5.5v13M15.5 5.5v13" {...common} />}
      {name === "skip-next" && <Path d="M5.5 6.5v11l8-5.5-8-5.5ZM18 6v12" {...common} />}
      {name === "skip-prev" && <Path d="M18.5 6.5v11l-8-5.5 8-5.5ZM6 6v12" {...common} />}
      {name === "headphones" && (
        <>
          <Path d="M4.5 16v-3.5a7.5 7.5 0 0 1 15 0V16" {...common} />
          <Rect x={3.5} y={14} width={4} height={6} rx={1.5} {...common} />
          <Rect x={16.5} y={14} width={4} height={6} rx={1.5} {...common} />
        </>
      )}
      {name === "download" && <Path d="M12 4.5v10M7.5 10.5 12 15l4.5-4.5M5 19.5h14" {...common} />}
      {(name === "eye" || name === "eye-off") && (
        <>
          <Path d="M2.8 12S6.2 5.8 12 5.8 21.2 12 21.2 12 17.8 18.2 12 18.2 2.8 12 2.8 12Z" {...common} />
          <Circle cx={12} cy={12} r={2.8} {...common} />
          {name === "eye-off" && <Path d="M4.5 4.5l15 15" {...common} />}
        </>
      )}
      {name === "help" && (
        <>
          <Circle cx={12} cy={12} r={9} {...common} />
          <Path d="M9.4 9.6a2.7 2.7 0 1 1 3.9 2.5c-.9.5-1.3 1-1.3 1.9M12 17v.2" {...common} />
        </>
      )}
      {name === "user" && (
        <>
          <Circle cx={12} cy={8.5} r={3.5} {...common} />
          <Path d="M5 19.5c1.2-3.3 3.8-5 7-5s5.8 1.7 7 5" {...common} />
        </>
      )}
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
      {name === "book" && <Path d="M12 6.5c-2-1.5-4.8-2-8-1.5v13c3.2-.5 6 0 8 1.5 2-1.5 4.8-2 8-1.5V5c-3.2-.5-6 0-8 1.5Zm0 0v13" {...common} />}
      {name === "sun" && (
        <>
          <Circle cx={12} cy={12} r={4} {...common} />
          <Path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" {...common} />
        </>
      )}
      {/* After-prayer adhkar: a mihrab arch. */}
      {name === "prayer" && <Path d="M5 20.5V11a7 7 0 0 1 14 0v9.5M3.5 20.5h17M12 4V2.5M9.5 20.5V16a2.5 2.5 0 0 1 5 0v4.5" {...common} />}
      {/* Waking: the sun rising over the horizon. */}
      {name === "sunrise" && <Path d="M3 19h18M6.5 19a5.5 5.5 0 0 1 11 0M12 3.5v5M9.5 6 12 3.5 14.5 6M4.3 13.2l1.5.9M19.7 13.2l-1.5.9" {...common} />}
      {/* Sleep: a crescent with a small z. */}
      {name === "sleep" && <Path d="M17.5 15.5A7 7 0 0 1 8.5 6.5a7 7 0 1 0 9 9ZM14.5 3.5h4l-4 4.5h4" {...common} />}
      {name === "moon" && <Path d="M19.5 14.5A7.5 7.5 0 0 1 9.5 4.5a7.5 7.5 0 1 0 10 10Z" {...common} />}
      {name === "bookmark" && <Path d="M7 4h10v16l-5-3.5L7 20Z" {...common} />}
      {name === "grid" && (
        <>
          <Rect x={4} y={4} width={6.5} height={6.5} rx={1.5} {...common} />
          <Rect x={13.5} y={4} width={6.5} height={6.5} rx={1.5} {...common} />
          <Rect x={4} y={13.5} width={6.5} height={6.5} rx={1.5} {...common} />
          <Rect x={13.5} y={13.5} width={6.5} height={6.5} rx={1.5} {...common} />
        </>
      )}
      {name === "beads" && (
        <>
          <Circle cx={12} cy={10} r={6} {...common} />
          <Path d="M12 16v4.5M10.5 21h3" {...common} />
          <Circle cx={12} cy={4} r={1} {...common} />
        </>
      )}
      {name === "reset" && <Path d="M5 12a7 7 0 1 0 2.1-5M5 4.5V8h3.5" {...common} />}
      {name === "plus" && <Path d="M12 5v14M5 12h14" {...common} />}
      {name === "minus" && <Path d="M5 12h14" {...common} />}
      {name === "star" && <Path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9Z" {...common} />}
      {name === "info" && (
        <>
          <Circle cx={12} cy={12} r={8.5} {...common} />
          <Path d="M12 11v5.5M12 7.8v.2" {...common} />
        </>
      )}
      {name === "close" && <Path d="m6.5 6.5 11 11M17.5 6.5l-11 11" {...common} />}
      {name === "sliders" && <Path d="M4 7h10M18 7h2M4 17h4M12 17h8M16 5v4M10 15v4" {...common} />}
    </Svg>
  );
}
