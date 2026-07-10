import React, { useEffect, useRef } from "react";
import { StyleSheet, View } from "react-native";
import { Circle, Path, Svg } from "react-native-svg";
import Animated, {
  cancelAnimation,
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";

// ─── Constants ──────────────────────────────────────────────────────────────
const NORMAL_MS = 3200; // ms per orbit at idle
const PURGE_MS = 680;   // ms per orbit during purge

// ─── Types ──────────────────────────────────────────────────────────────────
interface Props {
  isPurging?: boolean;
  purgeComplete?: boolean;
  onPurgeComplete?: () => void;
  size?: number;
}

// ─── Component ──────────────────────────────────────────────────────────────
export function ScrubSplashAnimation({
  isPurging = false,
  purgeComplete = false,
  onPurgeComplete,
  size = 220,
}: Props) {
  // ── Shared values ────────────────────────────────────────────────────────
  const shieldOpacity = useSharedValue(0);
  const shieldScale   = useSharedValue(0.75);
  const cardsOpacity  = useSharedValue(0);
  const card1Y        = useSharedValue(18);
  const card2Y        = useSharedValue(18);
  const ringRot       = useSharedValue(0);
  const glowIntensity = useSharedValue(0);
  const checkOpacity  = useSharedValue(0);
  const checkScale    = useSharedValue(0.5);
  const ringOpacity   = useSharedValue(0);

  // ── Spin management (recursive, variable speed) ──────────────────────────
  const speedRef  = useRef(NORMAL_MS);
  const aliveRef  = useRef(false);
  const spinFnRef = useRef<(() => void) | null>(null);

  const spin = () => {
    if (!aliveRef.current) return;
    const from = ringRot.value;
    ringRot.value = withTiming(
      from + 360,
      { duration: speedRef.current, easing: Easing.linear },
      (done) => {
        "worklet";
        if (done) runOnJS(spinFnRef.current ?? (() => {}))();
      }
    );
  };
  spinFnRef.current = spin;

  // ── Mount / unmount ──────────────────────────────────────────────────────
  useEffect(() => {
    aliveRef.current = true;

    // Shield fades + scales in
    shieldOpacity.value = withTiming(1, { duration: 500 });
    shieldScale.value   = withSpring(1, { damping: 14, stiffness: 100 });

    // Ring fades in then starts spinning
    ringOpacity.value = withDelay(150, withTiming(1, { duration: 400 }));

    // Cards bounce in staggered
    cardsOpacity.value = withDelay(220, withTiming(1, { duration: 380 }));
    card1Y.value = withDelay(220, withSpring(0, { damping: 11, stiffness: 150 }));
    card2Y.value = withDelay(300, withSpring(0, { damping: 11, stiffness: 150 }));

    // Ambient glow appears
    glowIntensity.value = withDelay(300, withTiming(1, { duration: 600 }));

    // Start orbital rotation
    setTimeout(spin, 180);

    return () => {
      aliveRef.current = false;
      cancelAnimation(ringRot);
    };
  }, []);

  // ── Purge trigger ────────────────────────────────────────────────────────
  useEffect(() => {
    if (isPurging) {
      // Accelerate ring
      speedRef.current = PURGE_MS;
      cancelAnimation(ringRot);
      spin();

      // Neon glow pulse
      glowIntensity.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 220 }),
          withTiming(0.25, { duration: 220 }),
        ),
        -1,
        false
      );

      // After 1 500 ms — complete sequence
      const t = setTimeout(() => {
        // Decelerate back to normal
        speedRef.current = NORMAL_MS;
        cancelAnimation(ringRot);
        spin();

        // Settle glow
        cancelAnimation(glowIntensity);
        glowIntensity.value = withTiming(1, { duration: 500 });

        // Validation tick appears
        checkOpacity.value = withTiming(1, { duration: 300 });
        checkScale.value   = withSpring(1, { damping: 10, stiffness: 160 });

        onPurgeComplete?.();
      }, 1500);

      return () => clearTimeout(t);
    }
  }, [isPurging]);

  // ── purgeComplete reset ───────────────────────────────────────────────────
  useEffect(() => {
    if (!isPurging && !purgeComplete) {
      // Reset checkmark
      checkOpacity.value = withTiming(0, { duration: 250 });
      checkScale.value   = withTiming(0.5, { duration: 250 });
      // Restore ambient
      cancelAnimation(glowIntensity);
      glowIntensity.value = withTiming(1, { duration: 600 });
      // Restore spin speed
      speedRef.current = NORMAL_MS;
    }
  }, [isPurging, purgeComplete]);

  // ── Derived sizes ─────────────────────────────────────────────────────────
  const RING    = size * 0.93;
  const SH_W    = size * 0.50;
  const SH_H    = size * 0.58;
  const CW      = Math.round(size * 0.175);
  const CH      = Math.round(size * 0.215);

  // ── Animated styles ───────────────────────────────────────────────────────
  const shieldStyle = useAnimatedStyle(() => ({
    opacity:   shieldOpacity.value,
    transform: [{ scale: shieldScale.value }],
  }));

  const card1Style = useAnimatedStyle(() => ({
    opacity:   cardsOpacity.value,
    transform: [{ translateY: card1Y.value }, { rotate: "-14deg" }],
  }));

  const card2Style = useAnimatedStyle(() => ({
    opacity:   cardsOpacity.value,
    transform: [{ translateY: card2Y.value }, { rotate: "10deg" }],
  }));

  const ringStyle = useAnimatedStyle(() => ({
    opacity:   ringOpacity.value,
    transform: [{ rotate: `${ringRot.value}deg` }],
  }));

  const glowStyle = useAnimatedStyle(() => ({
    opacity: glowIntensity.value * 0.18,
  }));

  const neonStyle = useAnimatedStyle(() => ({
    opacity: 0.4 + glowIntensity.value * 0.6,
  }));

  const checkStyle = useAnimatedStyle(() => ({
    opacity:   checkOpacity.value,
    transform: [{ scale: checkScale.value }],
  }));

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <View style={[s.root, { width: size, height: size }]}>

      {/* ── Ambient background glow ── */}
      <Animated.View style={[s.abs, s.center, glowStyle]}>
        <View style={{
          width: size * 0.55,
          height: size * 0.55,
          borderRadius: size * 0.275,
          backgroundColor: "#00D4AA",
        }} />
      </Animated.View>

      {/* ── Orbital ring (rotates) ── */}
      <Animated.View style={[s.abs, s.center, ringStyle]}>
        <Animated.View style={neonStyle}>
          <Svg width={RING} height={RING} viewBox="0 0 180 180">
            {/* Soft outer halos */}
            <Circle cx={90} cy={90} r={82} stroke="#00D4AA" strokeWidth={18} fill="none" opacity={0.04} />
            <Circle cx={90} cy={90} r={82} stroke="#00D4AA" strokeWidth={9}  fill="none" opacity={0.09} />

            {/* Main dashed orbit line */}
            <Circle
              cx={90} cy={90} r={82}
              stroke="#00D4AA" strokeWidth={1.6} fill="none"
              opacity={0.55}
              strokeDasharray="18 11"
            />

            {/* Bright leading arc */}
            <Circle
              cx={90} cy={90} r={82}
              stroke="#00D4AA" strokeWidth={3} fill="none"
              opacity={0.45}
              strokeDasharray="55 305"
            />

            {/* Satellite sphere at top (orbits as ring rotates) */}
            <Circle cx={90} cy={8}  r={24} fill="#00D4AA" opacity={0.04} />
            <Circle cx={90} cy={8}  r={16} fill="#00D4AA" opacity={0.14} />
            <Circle cx={90} cy={8}  r={9}  fill="#00D4AA" opacity={0.45} />
            <Circle cx={90} cy={8}  r={6}  fill="#00D4AA" opacity={1}    />
            {/* Specular highlight on satellite */}
            <Circle cx={88} cy={6}  r={1.8} fill="white"  opacity={0.6}  />
          </Svg>
        </Animated.View>
      </Animated.View>

      {/* ── Shield body ── */}
      <Animated.View style={[s.abs, s.center, shieldStyle]}>
        <Svg width={SH_W} height={SH_H} viewBox="0 0 100 118">
          {/* Outer glow halo */}
          <Path
            d="M50 4 L93 20 L93 57 C93 84 72 101 50 112 C28 101 7 84 7 57 L7 20 Z"
            fill="none" stroke="#00D4AA" strokeWidth={7} opacity={0.10}
          />
          {/* Shield fill */}
          <Path
            d="M50 7 L90 21 L90 56 C90 81 70 98 50 109 C30 98 10 81 10 56 L10 21 Z"
            fill="#08120F" stroke="#00D4AA" strokeWidth={2.2}
          />
          {/* Inner teal wash */}
          <Path
            d="M50 14 L83 25 L83 56 C83 77 66 92 50 101 C34 92 17 77 17 56 L17 25 Z"
            fill="#00D4AA" opacity={0.07}
          />
          {/* Top-edge highlight */}
          <Path
            d="M50 7 L90 21" stroke="#00D4AA" strokeWidth={1.4} opacity={0.55}
            strokeLinecap="round"
          />
        </Svg>
      </Animated.View>

      {/* ── Photo card 1 (left, slightly behind) ── */}
      <Animated.View style={[
        s.abs,
        { width: CW, height: CH, marginLeft: -size * 0.10, marginTop: size * 0.045 },
        card1Style,
      ]}>
        <View style={[s.card, { width: CW, height: CH }]}>
          <View style={s.cardBar} />
          <View style={s.cardBody}>
            <View style={s.cardSky} />
            <View style={s.cardGround} />
          </View>
        </View>
      </Animated.View>

      {/* ── Photo card 2 (right, front) ── */}
      <Animated.View style={[
        s.abs,
        { width: CW, height: CH, marginLeft: size * 0.065, marginTop: -size * 0.025 },
        card2Style,
      ]}>
        <View style={[s.card, s.cardFront, { width: CW, height: CH }]}>
          <View style={[s.cardBar, { backgroundColor: "#00B896" }]} />
          <View style={s.cardBody}>
            <View style={[s.cardSky, { opacity: 0.55 }]} />
            <View style={[s.cardGround, { opacity: 0.55, height: "45%" }]} />
          </View>
        </View>
      </Animated.View>

      {/* ── Purge-complete checkmark ── */}
      <Animated.View style={[s.abs, s.center, checkStyle]}>
        <View style={s.checkShadow}>
          <Svg width={46} height={46} viewBox="0 0 46 46">
            <Circle cx={23} cy={23} r={22} fill="#00D4AA" />
            <Circle cx={23} cy={23} r={22} fill="none" stroke="white" strokeWidth={1} opacity={0.3} />
            <Path
              d="M11 23 L19 31 L35 13"
              stroke="white" strokeWidth={3.2}
              strokeLinecap="round" strokeLinejoin="round"
              fill="none"
            />
          </Svg>
        </View>
      </Animated.View>

    </View>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  root: {
    alignItems: "center",
    justifyContent: "center",
  },
  abs: {
    position: "absolute",
  },
  center: {
    alignItems: "center",
    justifyContent: "center",
  },
  card: {
    borderRadius: 7,
    backgroundColor: "#111E1B",
    borderWidth: 1.2,
    borderColor: "rgba(0,212,170,0.55)",
    overflow: "hidden",
  },
  cardFront: {
    backgroundColor: "#0C1916",
    borderColor: "#00D4AA",
    shadowColor: "#00D4AA",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.35,
    shadowRadius: 6,
    elevation: 5,
  },
  cardBar: {
    height: 4,
    backgroundColor: "#00D4AA",
    opacity: 0.7,
  },
  cardBody: {
    flex: 1,
    padding: 3,
    gap: 2,
    justifyContent: "flex-end",
  },
  cardSky: {
    flex: 1,
    backgroundColor: "#00D4AA",
    opacity: 0.12,
    borderRadius: 2,
  },
  cardGround: {
    height: "40%",
    backgroundColor: "#00D4AA",
    opacity: 0.3,
    borderRadius: 2,
  },
  checkShadow: {
    shadowColor: "#00D4AA",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 14,
    elevation: 8,
  },
});
