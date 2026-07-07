import React, { useEffect } from "react";
import { View, StyleSheet, useWindowDimensions } from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  Easing,
} from "react-native-reanimated";

const CONFETTI_COUNT = 40;
const COLORS = ["#FF6C11", "#FFB822", "#2ECA7F", "#3BC9B6", "#FF8833", "#FFC099"];

function Piece({ index, width, height }: { index: number; width: number; height: number }) {
  const x = useSharedValue(width / 2);
  const y = useSharedValue(height / 2);
  const rot = useSharedValue(0);
  const op = useSharedValue(1);

  useEffect(() => {
    const angle = Math.random() * Math.PI * 2;
    const distance = 180 + Math.random() * 240;
    const targetX = width / 2 + Math.cos(angle) * distance;
    const targetY = height / 2 + Math.sin(angle) * distance + 200;
    const delay = Math.random() * 200;
    x.value = withDelay(delay, withTiming(targetX, { duration: 1200, easing: Easing.out(Easing.quad) }));
    y.value = withDelay(delay, withTiming(targetY, { duration: 1400, easing: Easing.out(Easing.quad) }));
    rot.value = withTiming(Math.random() * 720, { duration: 1400 });
    op.value = withDelay(1000, withTiming(0, { duration: 500 }));
  }, [width, height]);

  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }, { translateY: y.value }, { rotate: `${rot.value}deg` }],
    opacity: op.value,
  }));

  const color = COLORS[index % COLORS.length];
  const size = 8 + Math.random() * 6;
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: "absolute",
          width: size,
          height: size * 1.6,
          backgroundColor: color,
          borderRadius: 2,
          left: -size / 2,
          top: -size / 2,
        },
        style,
      ]}
    />
  );
}

export default function Confetti({ show }: { show: boolean }) {
  const { width, height } = useWindowDimensions();
  if (!show) return null;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {Array.from({ length: CONFETTI_COUNT }).map((_, i) => (
        <Piece key={`${show}-${i}`} index={i} width={width} height={height} />
      ))}
    </View>
  );
}
