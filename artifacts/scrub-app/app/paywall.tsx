import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useScrub } from "@/context/ScrubContext";

const FEATURES = [
  { icon: "zap",       label: "Unlimited cleanings per day" },
  { icon: "video",     label: "Video metadata stripping (coming soon)" },
  { icon: "shield",    label: "Batch processing mode" },
  { icon: "slash",     label: "Zero ads, forever" },
];

export default function PaywallScreen() {
  const insets = useSafeAreaInsets();
  const { purchasePro, setShowPaywall } = useScrub();
  const [purchasing, setPurchasing] = useState(false);

  const handleClose = () => {
    setShowPaywall(false);
    if (router.canGoBack()) router.back();
  };

  const handlePurchase = async () => {
    setPurchasing(true);
    await purchasePro();
    setPurchasing(false);
  };

  const topPad    = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  return (
    <View style={styles.root}>
      {/* Deep navy → indigo background */}
      <LinearGradient
        colors={["#0C0830", "#080618", "#06071A"]}
        style={StyleSheet.absoluteFill}
      />

      {/* Top purple glow halo */}
      <View style={[styles.topHalo, { top: topPad - 40 }]} />

      {/* Close */}
      <Pressable
        style={[styles.closeBtn, { top: topPad + 12 }]}
        onPress={handleClose}
        hitSlop={12}
      >
        <Feather name="x" size={22} color="rgba(255,255,255,0.45)" />
      </Pressable>

      <View style={[styles.content, { paddingTop: topPad + 56, paddingBottom: bottomPad + 24 }]}>

        {/* Badge */}
        <View style={styles.badge}>
          <LinearGradient
            colors={["#3B7BFF", "#9B3EFF"]}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
            style={styles.badgeGradientBorder}
          >
            <View style={styles.badgeInner}>
              <Feather name="shield" size={13} color="#8B9FFF" />
              <Text style={styles.badgeText}>SCRUB PRO</Text>
            </View>
          </LinearGradient>
        </View>

        <Text style={styles.headline}>Protect Without{"\n"}Limits</Text>
        <Text style={styles.subheadline}>
          Unlimited privacy, one simple subscription.
        </Text>

        {/* Features card */}
        <View style={styles.featuresCard}>
          <LinearGradient
            colors={["rgba(59,123,255,0.08)", "rgba(155,62,255,0.08)"]}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          {FEATURES.map((feat) => (
            <View key={feat.icon} style={styles.featureRow}>
              <View style={styles.featureIconWrap}>
                <LinearGradient
                  colors={["rgba(59,123,255,0.22)", "rgba(155,62,255,0.22)"]}
                  start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                  style={styles.featureIconBg}
                >
                  <Feather name={feat.icon as any} size={15} color="#8B9FFF" />
                </LinearGradient>
              </View>
              <Text style={styles.featureLabel}>{feat.label}</Text>
              <Feather name="check" size={14} color="#5B6EFF" />
            </View>
          ))}
        </View>

        {/* Price */}
        <View style={styles.priceRow}>
          <Text style={styles.price}>$4.99</Text>
          <Text style={styles.pricePer}> / month</Text>
        </View>
        <Text style={styles.priceNote}>Cancel anytime. No commitment.</Text>

        {/* CTA button */}
        <Pressable
          style={({ pressed }) => [styles.purchaseBtn, { opacity: pressed || purchasing ? 0.82 : 1 }]}
          onPress={handlePurchase}
          disabled={purchasing}
        >
          <LinearGradient
            colors={["#3B7BFF", "#7B42FF", "#9B3EFF"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.purchaseBtnGradient}
          >
            {purchasing ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Feather name="zap" size={18} color="#fff" />
                <Text style={styles.purchaseBtnText}>Upgrade to Pro</Text>
              </>
            )}
          </LinearGradient>
        </Pressable>

        {/* Glow under button */}
        <View style={styles.btnGlow} />

        <Pressable style={styles.restoreBtn} onPress={() => {}}>
          <Text style={styles.restoreText}>Restore purchases</Text>
        </Pressable>

        <Text style={styles.legalText}>
          Payment charged to your account. Subscriptions auto-renew unless
          cancelled 24 hours before the end of the current period.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#06071A",
  },
  topHalo: {
    position: "absolute",
    alignSelf: "center",
    width: 320,
    height: 320,
    borderRadius: 160,
    backgroundColor: "#3B7BFF",
    opacity: 0.08,
  },
  closeBtn: {
    position: "absolute",
    right: 20,
    zIndex: 10,
    padding: 8,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    alignItems: "center",
  },
  badge: {
    marginBottom: 28,
    borderRadius: 100,
    overflow: "hidden",
  },
  badgeGradientBorder: {
    padding: 1.2,
    borderRadius: 100,
  },
  badgeInner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#0E1030",
    borderRadius: 100,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  badgeText: {
    color: "#8B9FFF",
    fontSize: 11,
    fontWeight: "700" as const,
    letterSpacing: 2.5,
    fontFamily: "Inter_700Bold",
  },
  headline: {
    fontSize: 34,
    fontWeight: "700" as const,
    color: "#F0F0F5",
    textAlign: "center",
    fontFamily: "Inter_700Bold",
    marginBottom: 12,
    letterSpacing: -0.8,
    lineHeight: 42,
  },
  subheadline: {
    fontSize: 15,
    color: "rgba(240,240,245,0.50)",
    textAlign: "center",
    fontFamily: "Inter_400Regular",
    marginBottom: 36,
  },
  featuresCard: {
    width: "100%",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "rgba(91,110,255,0.2)",
    padding: 20,
    gap: 18,
    marginBottom: 36,
    overflow: "hidden",
  },
  featureRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  featureIconWrap: {
    borderRadius: 10,
    overflow: "hidden",
  },
  featureIconBg: {
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 10,
  },
  featureLabel: {
    flex: 1,
    fontSize: 14,
    color: "#E0E0F0",
    fontFamily: "Inter_500Medium",
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "baseline",
    marginBottom: 4,
  },
  price: {
    fontSize: 48,
    fontWeight: "700" as const,
    color: "#F0F0F5",
    fontFamily: "Inter_700Bold",
    letterSpacing: -1.5,
  },
  pricePer: {
    fontSize: 17,
    color: "rgba(240,240,245,0.45)",
    fontFamily: "Inter_400Regular",
  },
  priceNote: {
    fontSize: 12,
    color: "rgba(240,240,245,0.35)",
    fontFamily: "Inter_400Regular",
    marginBottom: 28,
  },
  purchaseBtn: {
    width: "100%",
    borderRadius: 16,
    overflow: "hidden",
    marginBottom: 0,
  },
  purchaseBtnGradient: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 19,
    gap: 10,
  },
  purchaseBtnText: {
    fontSize: 16,
    fontWeight: "700" as const,
    color: "#fff",
    fontFamily: "Inter_700Bold",
    letterSpacing: 0.3,
  },
  btnGlow: {
    width: 200,
    height: 20,
    borderRadius: 100,
    backgroundColor: "#5B6EFF",
    opacity: 0.25,
    marginTop: 4,
    marginBottom: 20,
  },
  restoreBtn: {
    padding: 10,
    marginBottom: 16,
  },
  restoreText: {
    fontSize: 13,
    color: "rgba(240,240,245,0.35)",
    fontFamily: "Inter_400Regular",
    textDecorationLine: "underline",
  },
  legalText: {
    fontSize: 11,
    color: "rgba(240,240,245,0.22)",
    textAlign: "center",
    fontFamily: "Inter_400Regular",
    lineHeight: 16,
    paddingHorizontal: 10,
  },
});
