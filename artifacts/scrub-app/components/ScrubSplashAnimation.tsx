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

// ─── Brand palette ────────────────────────────────────────────────────────────
const COBALT  = "#3B7BFF";
const PURPLE  = "#9B3EFF";
const GLOW    = "#5B6EFF";
const SHIELD_BG = "#070A1E";

// ─── Animation constants ──────────────────────────────────────────────────────
const NORMAL_MS = 3200;
const PURGE_MS  = 680;

// ─── Types ────────────────────────────────────────────────────────────────────
interface Props {
  isPurging?: boolean;
  purgeComplete?: boolean;
  onPurgeComplete?: () => void;
  size?: number;
}

// ─── Component ────────────────────────────────────────────────────────────────
export function ScrubSplashAnimation({
  isPurging = false,
  purgeComplete = false,
  onPurgeComplete,
  size = 220,
}: Props) {
  // ── Shared values ─────────────────────────────────────────────────────────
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

  // ── Spin management (recursive — true variable speed) ─────────────────────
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

  // ── Mount / unmount ───────────────────────────────────────────────────────
  useEffect(() => {
    aliveRef.current = true;

    shieldOpacity.value = withTiming(1, { duration: 500 });
    shieldScale.value   = withSpring(1, { damping: 14, stiffness: 100 });

    ringOpacity.value   = withDelay(150, withTiming(1, { duration: 400 }));

    cardsOpacity.value  = withDelay(220, withTiming(1, { duration: 380 }));
    card1Y.value        = withDelay(220, withSpring(0, { damping: 11, stiffness: 150 }));
    card2Y.value        = withDelay(300, withSpring(0, { damping: 11, stiffness: 150 }));

    glowIntensity.value = withDelay(300, withTiming(1, { duration: 600 }));

    setTimeout(spin, 180);

    return () => {
      aliveRef.current = false;
      cancelAnimation(ringRot);
    };
  }, []);

  // ── Purge trigger ─────────────────────────────────────────────────────────
  useEffect(() => {
    if (isPurging) {
      speedRef.current = PURGE_MS;
      cancelAnimation(ringRot);
      spin();

      glowIntensity.value = withRepeat(
        withSequence(
          withTiming(1,    { duration: 220 }),
          withTiming(0.25, { duration: 220 }),
        ),
        -1,
        false
      );

      const t = setTimeout(() => {
        speedRef.current = NORMAL_MS;
        cancelAnimation(ringRot);
        spin();

        cancelAnimation(glowIntensity);
        glowIntensity.value = withTiming(1, { duration: 500 });

        checkOpacity.value = withTiming(1, { duration: 300 });
        checkScale.value   = withSpring(1, { damping: 10, stiffness: 160 });

        onPurgeComplete?.();
      }, 1500);

      return () => clearTimeout(t);
    }
  }, [isPurging]);

  // ── Reset ─────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!isPurging && !purgeComplete) {
      checkOpacity.value  = withTiming(0, { duration: 250 });
      checkScale.value    = withTiming(0.5, { duration: 250 });
      cancelAnimation(glowIntensity);
      glowIntensity.value = withTiming(1, { duration: 600 });
      speedRef.current    = NORMAL_MS;
    }
  }, [isPurging, purgeComplete]);

  // ── Derived sizes ─────────────────────────────────────────────────────────
  const RING  = size * 0.93;
  const SH_W  = size * 0.50;
  const SH_H  = size * 0.58;
  const CW    = Math.round(size * 0.175);
  const CH    = Math.round(size * 0.215);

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
    opacity: glowIntensity.value * 0.16,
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

      {/* Ambient blue-purple glow */}
      <Animated.View style={[s.abs, s.center, glowStyle]}>
        <View style={{
          width: size * 0.55,
          height: size * 0.55,
          borderRadius: size * 0.275,
          backgroundColor: GLOW,
        }} />
      </Animated.View>

      {/* Orbital ring (rotates) */}
      <Animated.View style={[s.abs, s.center, ringStyle]}>
        <Animated.View style={neonStyle}>
          <Svg width={RING} height={RING} viewBox="0 0 180 180">
            {/* Soft halos — blue outer, purple inner */}
            <Circle cx={90} cy={90} r={82} stroke={COBALT}  strokeWidth={18} fill="none" opacity={0.04} />
            <Circle cx={90} cy={90} r={82} stroke={PURPLE}  strokeWidth={9}  fill="none" opacity={0.07} />

            {/* Main dashed orbit — cobalt */}
            <Circle
              cx={90} cy={90} r={82}
              stroke={COBALT} strokeWidth={1.6} fill="none"
              opacity={0.55}
              strokeDasharray="18 11"
            />

            {/* Leading arc — purple tint */}
            <Circle
              cx={90} cy={90} r={82}
              stroke={PURPLE} strokeWidth={3} fill="none"
              opacity={0.40}
              strokeDasharray="55 305"
            />

            {/* Satellite at top (orbits as ring rotates) */}
            <Circle cx={90} cy={8} r={24} fill={COBALT}  opacity={0.04} />
            <Circle cx={90} cy={8} r={16} fill={COBALT}  opacity={0.13} />
            <Circle cx={90} cy={8} r={9}  fill={COBALT}  opacity={0.45} />
            <Circle cx={90} cy={8} r={6}  fill={PURPLE}  opacity={0.85} />
            <Circle cx={88} cy={6} r={1.8} fill="white"  opacity={0.65} />
          </Svg>
        </Animated.View>
      </Animated.View>

      {/* Shield body */}
      <Animated.View style={[s.abs, s.center, shieldStyle]}>
        <Svg width={SH_W} height={SH_H} viewBox="0 0 100 118">
          {/* Outer glow halo — cobalt */}
          <Path
            d="M50 4 L93 20 L93 57 C93 84 72 101 50 112 C28 101 7 84 7 57 L7 20 Z"
            fill="none" stroke={COBALT} strokeWidth={7} opacity={0.10}
          />
          {/* Shield fill */}
          <Path
            d="M50 7 L90 21 L90 56 C90 81 70 98 50 109 C30 98 10 81 10 56 L10 21 Z"
            fill={SHIELD_BG} stroke={GLOW} strokeWidth={2.2}
          />
          {/* Inner purple wash */}
          <Path
            d="M50 14 L83 25 L83 56 C83 77 66 92 50 101 C34 92 17 77 17 56 L17 25 Z"
            fill={PURPLE} opacity={0.07}
          />
          {/* Top edge highlight */}
          <Path
            d="M50 7 L90 21"
            stroke={COBALT} strokeWidth={1.4} opacity={0.6}
            strokeLinecap="round"
          />
        </Svg>
      </Animated.View>

      {/* Photo card 1 (left, slightly behind) */}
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

      {/* Photo card 2 (right, front) */}
      <Animated.View style={[
        s.abs,
        { width: CW, height: CH, marginLeft: size * 0.065, marginTop: -size * 0.025 },
        card2Style,
      ]}>
        <View style={[s.card, s.cardFront, { width: CW, height: CH }]}>
          <View style={[s.cardBar, { backgroundColor: PURPLE, opacity: 0.9 }]} />
          <View style={s.cardBody}>
            <View style={[s.cardSky, { opacity: 0.5 }]} />
            <View style={[s.cardGround, { opacity: 0.5, height: "45%" }]} />
          </View>
        </View>
      </Animated.View>

      {/* Purge-complete checkmark */}
      <Animated.View style={[s.abs, s.center, checkStyle]}>
        <View style={s.checkShadow}>
          <Svg width={46} height={46} viewBox="0 0 46 46">
            <Circle cx={23} cy={23} r={22} fill={COBALT} />
            <Circle cx={23} cy={23} r={22} fill={PURPLE} opacity={0.4} />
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

// ─── Styles ───────────────────────────────────────────────────────────────────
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
    backgroundColor: "#0E1030",
    borderWidth: 1.2,
    borderColor: "rgba(91,110,255,0.5)",
    overflow: "hidden",
  },
  cardFront: {
    backgroundColor: "#0A0C28",
    borderColor: GLOW,
    shadowColor: COBALT,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 6,
    elevation: 5,
  },
  cardBar: {
    height: 4,
    backgroundColor: COBALT,
    opacity: 0.75,
  },
  cardBody: {
    flex: 1,
    padding: 3,
    gap: 2,
    justifyContent: "flex-end",
  },
  cardSky: {
    flex: 1,
    backgroundColor: GLOW,
    opacity: 0.13,
    borderRadius: 2,
  },
  cardGround: {
    height: "40%",
    backgroundColor: PURPLE,
    opacity: 0.3,
    borderRadius: 2,
  },
  checkShadow: {
    shadowColor: COBALT,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.65,
    shadowRadius: 16,
    elevation: 8,
  },
});
