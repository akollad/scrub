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
import { useColors } from "@/hooks/useColors";

const FEATURES = [
  { icon: "zap", label: "Unlimited cleanings per day" },
  { icon: "video", label: "Video metadata stripping (coming soon)" },
  { icon: "shield", label: "Batch processing mode" },
  { icon: "slash", label: "Zero ads, forever" },
];

export default function PaywallScreen() {
  const colors = useColors();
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

  const topPad =
    Platform.OS === "web" ? 67 : insets.top;
  const bottomPad =
    Platform.OS === "web" ? 34 : insets.bottom;

  return (
    <View style={[styles.root, { backgroundColor: "#07071A" }]}>
      <LinearGradient
        colors={["#1A0A3E", "#0A0520", "#07071A"]}
        style={StyleSheet.absoluteFill}
      />

      <Pressable
        style={[styles.closeBtn, { top: topPad + 12 }]}
        onPress={handleClose}
        hitSlop={12}
      >
        <Feather name="x" size={22} color="rgba(255,255,255,0.5)" />
      </Pressable>

      <View style={[styles.content, { paddingTop: topPad + 56, paddingBottom: bottomPad + 24 }]}>
        <View style={styles.badge}>
          <Feather name="shield" size={16} color="#00D4AA" />
          <Text style={styles.badgeText}>SCRUB PRO</Text>
        </View>

        <Text style={styles.headline}>Protect Without Limits</Text>
        <Text style={styles.subheadline}>
          Unlimited privacy, one simple subscription.
        </Text>

        <View style={styles.featuresCard}>
          {FEATURES.map((feat) => (
            <View key={feat.icon} style={styles.featureRow}>
              <View style={styles.featureIcon}>
                <Feather name={feat.icon as any} size={16} color="#00D4AA" />
              </View>
              <Text style={styles.featureLabel}>{feat.label}</Text>
            </View>
          ))}
        </View>

        <View style={styles.priceRow}>
          <Text style={styles.price}>$4.99</Text>
          <Text style={styles.pricePer}> / month</Text>
        </View>
        <Text style={styles.priceNote}>Cancel anytime. No commitment.</Text>

        <Pressable
          style={({ pressed }) => [
            styles.purchaseBtn,
            { opacity: pressed || purchasing ? 0.85 : 1 },
          ]}
          onPress={handlePurchase}
          disabled={purchasing}
        >
          <LinearGradient
            colors={["#00D4AA", "#00A87E"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.purchaseBtnGradient}
          >
            {purchasing ? (
              <ActivityIndicator color="#000" />
            ) : (
              <>
                <Feather name="zap" size={18} color="#000" />
                <Text style={styles.purchaseBtnText}>Upgrade to Pro</Text>
              </>
            )}
          </LinearGradient>
        </Pressable>

        <Pressable style={styles.restoreBtn} onPress={() => {}}>
          <Text style={styles.restoreText}>Restore purchases</Text>
        </Pressable>

        <Text style={styles.legalText}>
          Payment charged to your account. Subscriptions auto-renew unless cancelled 24 hours before the end of the current period.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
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
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(0, 212, 170, 0.12)",
    borderRadius: 100,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: "rgba(0, 212, 170, 0.3)",
    marginBottom: 24,
  },
  badgeText: {
    color: "#00D4AA",
    fontSize: 11,
    fontWeight: "700" as const,
    letterSpacing: 2,
    fontFamily: "Inter_700Bold",
  },
  headline: {
    fontSize: 32,
    fontWeight: "700" as const,
    color: "#F0F0F5",
    textAlign: "center",
    fontFamily: "Inter_700Bold",
    marginBottom: 10,
    letterSpacing: -0.5,
  },
  subheadline: {
    fontSize: 15,
    color: "rgba(240,240,245,0.55)",
    textAlign: "center",
    fontFamily: "Inter_400Regular",
    marginBottom: 36,
  },
  featuresCard: {
    width: "100%",
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    padding: 20,
    gap: 16,
    marginBottom: 36,
  },
  featureRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  featureIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: "rgba(0, 212, 170, 0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  featureLabel: {
    flex: 1,
    fontSize: 14,
    color: "#F0F0F5",
    fontFamily: "Inter_500Medium",
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "baseline",
    marginBottom: 4,
  },
  price: {
    fontSize: 44,
    fontWeight: "700" as const,
    color: "#F0F0F5",
    fontFamily: "Inter_700Bold",
    letterSpacing: -1,
  },
  pricePer: {
    fontSize: 16,
    color: "rgba(240,240,245,0.5)",
    fontFamily: "Inter_400Regular",
  },
  priceNote: {
    fontSize: 12,
    color: "rgba(240,240,245,0.4)",
    fontFamily: "Inter_400Regular",
    marginBottom: 28,
  },
  purchaseBtn: {
    width: "100%",
    borderRadius: 14,
    overflow: "hidden",
    marginBottom: 14,
  },
  purchaseBtnGradient: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 18,
    gap: 10,
  },
  purchaseBtnText: {
    fontSize: 16,
    fontWeight: "700" as const,
    color: "#000",
    fontFamily: "Inter_700Bold",
  },
  restoreBtn: {
    padding: 10,
    marginBottom: 16,
  },
  restoreText: {
    fontSize: 13,
    color: "rgba(240,240,245,0.4)",
    fontFamily: "Inter_400Regular",
    textDecorationLine: "underline",
  },
  legalText: {
    fontSize: 11,
    color: "rgba(240,240,245,0.25)",
    textAlign: "center",
    fontFamily: "Inter_400Regular",
    lineHeight: 16,
    paddingHorizontal: 10,
  },
});
