// North-up compass dial. With a live heading the dial turns so it matches the
// phone; the Kaaba marker sits at the Qibla bearing.
import Svg, { Circle, G, Line, Path, Rect, Text as SvgText } from "react-native-svg";
import { usePrefs } from "@/lib/prefs";

export function Dial({ bearing, heading, labels, label, isStatic = false, facing = false }: { bearing: number; heading: number; labels: string[]; label: string; isStatic?: boolean; facing?: boolean }) {
  const { colors } = usePrefs();
  const ticks = Array.from({ length: 36 }, (_, i) => i * 10);
  const ring = facing ? colors.success : colors.borderSubtle;
  return (
    <Svg width="100%" height={300} viewBox="-120 -120 240 240" accessibilityRole="image" accessibilityLabel={label}>
      <G transform={`rotate(${-heading})`}>
        <Circle r={108} fill={colors.bgSurface} stroke={ring} strokeWidth={facing ? 4 : 2} />
        {ticks.map((a) => (
          <Line key={a} x1={0} y1={-108} x2={0} y2={a % 90 === 0 ? -94 : -101} transform={`rotate(${a})`} stroke={colors.textSecondary} strokeWidth={a % 90 === 0 ? 2.5 : 1.2} />
        ))}
        {labels.map((l, i) => {
          const a = (i * 90 * Math.PI) / 180;
          const x = Math.sin(a) * 80;
          const y = -Math.cos(a) * 80;
          return (
            <SvgText
              key={l}
              x={x}
              y={y + 6}
              transform={`rotate(${heading} ${x} ${y})`}
              textAnchor="middle"
              fontSize={16}
              fontWeight={i === 0 ? "700" : "500"}
              fill={i === 0 ? colors.danger : colors.textPrimary}
            >
              {l}
            </SvgText>
          );
        })}
        <G transform={`rotate(${bearing})`}>
          <Line x1={0} y1={0} x2={0} y2={-70} stroke={colors.brandPrimary} strokeWidth={4} strokeLinecap="round" />
          <Path d="M0 -92 L-9 -72 L9 -72 Z" fill={colors.brandPrimary} />
          <Rect x={-7} y={-106} width={14} height={14} rx={2} fill={colors.textPrimary} stroke={colors.brandAccent} strokeWidth={1.5} />
        </G>
        <Circle r={5} fill={colors.textPrimary} />
      </G>
      {!isStatic && <Path d="M0 -119 L-6 -110 L6 -110 Z" fill={colors.textPrimary} />}
    </Svg>
  );
}
