import Svg, { Path, Rect } from 'react-native-svg';

/** The Vehiclepedia mark: a V in a square, as on the website and app icon. */
export function Logo({ size = 28, color = '#FFFFFF' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 1024 1024" accessibilityElementsHidden>
      <Rect
        x={60}
        y={60}
        width={904}
        height={904}
        fill="none"
        stroke={color}
        strokeOpacity={0.85}
        strokeWidth={44}
      />
      <Path d="M218 206H326L512 684 698 206H806L574 800H450Z" fill={color} />
    </Svg>
  );
}
