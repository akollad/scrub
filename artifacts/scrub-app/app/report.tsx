import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useScrub } from "@/context/ScrubContext";

function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDate(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function BigStat({ value, label, color }: { value: string; label: string; color: string }) {
  return (
    <View style={[bigStyles.card, { borderColor: color + "33" }]}>
      <LinearGradient
        colors={[color + "18", color + "06"]}
        style={bigStyles.grad}
      >
        <Text style={[bigStyles.value, { color }]}>{value}</Text>
        <Text style={bigStyles.label}>{label}</Text>
      </LinearGradient>
    </View>
  );
}

const bigStyles = StyleSheet.create({
  card: {
    flex: 1,
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1,
  },
  grad: {
    padding: 16,
    alignItems: "center",
    gap: 4,
  },
  value: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.5,
  },
  label: {
    fontSize: 10,
    fontFamily: "Inter_600SemiBold",
    color: "#7777AA",
    textTransform: "uppercase",
    letterSpacing: 0.8,
    textAlign: "center",
  },
});

function FieldRow({
  icon,
  label,
  count,
  color,
}: {
  icon: string;
  label: string;
  count: number;
  color: string;
}) {
  const active = count > 0;
  return (
    <View style={fieldStyles.row}>
      <View style={[fieldStyles.iconWrap, { backgroundColor: active ? color + "18" : "rgba(119,119,170,0.06)" }]}>
        <Feather name={icon as any} size={14} color={active ? color : "#444466"} />
      </View>
      <Text style={[fieldStyles.label, { color: active ? "#C0C0D8" : "#444466" }]}>{label}</Text>
      <Text style={[fieldStyles.count, { color: active ? color : "#444466" }]}>
        {active ? `${count} removed` : "none"}
      </Text>
    </View>
  );
}

const fieldStyles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#252540",
  },
  iconWrap: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    flex: 1,
    fontSize: 13,
    fontFamily: "Inter_500Medium",
  },
  count: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
  },
});

export default function ReportScreen() {
  const insets = useSafeAreaInsets();
  const { lifetimeStats } = useScrub();
  const topPad = Platform.OS === "web" ? 60 : insets.top;
  const bottomPad = Platform.OS === "web" ? 24 : insets.bottom;

  const stats = lifetimeStats;
  const hasData = stats.totalCleaned > 0;

  const handleShare = async () => {
    const lines = [
      "🛡️ My Scrub Privacy Report",
      "",
      `📸 ${stats.totalCleaned} photo${stats.totalCleaned !== 1 ? "s" : ""} cleaned`,
      `📍 ${stats.totalGpsStripped} GPS location${stats.totalGpsStripped !== 1 ? "s" : ""} removed`,
      `📱 ${stats.totalDeviceStripped} device fingerprint${stats.totalDeviceStripped !== 1 ? "s" : ""} stripped`,
      `📅 ${stats.totalDateStripped} timestamp${stats.totalDateStripped !== 1 ? "s" : ""} erased`,
      `💾 ${formatBytes(stats.totalBytesSaved)} of metadata eliminated`,
      "",
      "Protected with Scrub — Privacy Guard",
    ];
    try {
      await Share.share({ message: lines.join("\n") });
    } catch { /* ignore */ }
  };

  return (
    <View style={[styles.root, { paddingTop: topPad }]}>
      <View style={styles.header}>
        <View style={styles.logoRow}>
          <View style={styles.logoIcon}>
            <Feather name="bar-chart-2" size={14} color="#00D4AA" />
          </View>
          <Text style={styles.headerTitle}>Privacy Report</Text>
        </View>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Feather name="x" size={22} color="rgba(240,240,245,0.4)" />
        </Pressable>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[styles.content, { paddingBottom: bottomPad + 24 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero card */}
        <LinearGradient
          colors={["rgba(0,212,170,0.12)", "rgba(0,212,170,0.03)", "transparent"]}
          style={styles.heroCard}
        >
          <View style={styles.shieldWrap}>
            <LinearGradient
              colors={["rgba(0,212,170,0.2)", "rgba(0,212,170,0.06)"]}
              style={styles.shieldBg}
            >
              <Feather name="shield" size={36} color="#00D4AA" />
            </LinearGradient>
          </View>
          <Text style={styles.heroTitle}>Your Privacy Summary</Text>
          {stats.firstCleanDate ? (
            <Text style={styles.heroSub}>
              Since {formatDate(stats.firstCleanDate)}
              {stats.lastCleanDate && stats.lastCleanDate !== stats.firstCleanDate
                ? ` · Last cleaned ${formatDate(stats.lastCleanDate)}`
                : ""}
            </Text>
          ) : (
            <Text style={styles.heroSub}>Clean your first photo to start tracking</Text>
          )}
        </LinearGradient>

        {/* Big stats row */}
        <View style={styles.bigRow}>
          <BigStat
            value={String(stats.totalCleaned)}
            label={"Photos\nCleaned"}
            color="#00D4AA"
          />
          <BigStat
            value={formatBytes(stats.totalBytesSaved)}
            label={"Metadata\nEliminated"}
            color="#FF8C00"
          />
        </View>

        {/* Field breakdown */}
        <View style={styles.breakdownCard}>
          <Text style={styles.breakdownTitle}>Data Stripped by Type</Text>
          <FieldRow
            icon="map-pin"
            label="GPS Locations"
            count={stats.totalGpsStripped}
            color="#FF4B4B"
          />
          <FieldRow
            icon="camera"
            label="Device Fingerprints"
            count={stats.totalDeviceStripped}
            color="#FF8C00"
          />
          <FieldRow
            icon="calendar"
            label="Timestamps"
            count={stats.totalDateStripped}
            color="#A78BFA"
          />
          <View style={[fieldStyles.row, { borderBottomWidth: 0 }]}>
            <View style={[fieldStyles.iconWrap, { backgroundColor: "rgba(0,212,170,0.1)" }]}>
              <Feather name="hard-drive" size={14} color="#00D4AA" />
            </View>
            <Text style={[fieldStyles.label, { color: stats.totalBytesSaved > 0 ? "#C0C0D8" : "#444466" }]}>
              File Size Saved
            </Text>
            <Text style={[fieldStyles.count, { color: stats.totalBytesSaved > 0 ? "#00D4AA" : "#444466" }]}>
              {stats.totalBytesSaved > 0 ? formatBytes(stats.totalBytesSaved) : "none"}
            </Text>
          </View>
        </View>

        {/* Share button */}
        {hasData && (
          <Pressable
            style={({ pressed }) => [styles.shareBtn, { opacity: pressed ? 0.85 : 1 }]}
            onPress={handleShare}
          >
            <LinearGradient
              colors={["#00D4AA", "#00A87E"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.shareBtnGrad}
            >
              <Feather name="share-2" size={17} color="#000" />
              <Text style={styles.shareBtnText}>Share My Privacy Stats</Text>
            </LinearGradient>
          </Pressable>
        )}

        {hasData && (
          <View style={styles.hint}>
            <Feather name="info" size={12} color="#444466" />
            <Text style={styles.hintText}>
              Screenshot this screen to share as an image
            </Text>
          </View>
        )}

        {!hasData && (
          <View style={styles.emptyHint}>
            <Feather name="shield" size={20} color="#444466" />
            <Text style={styles.emptyHintTitle}>No cleanings yet</Text>
            <Text style={styles.emptyHintSub}>
              Clean your first photo and your stats will appear here.
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#070710",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  logoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  logoIcon: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: "rgba(0, 212, 170, 0.1)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(0, 212, 170, 0.2)",
  },
  headerTitle: {
    fontSize: 17,
    fontFamily: "Inter_700Bold",
    color: "#F0F0F5",
    letterSpacing: 0.3,
  },
  content: {
    paddingHorizontal: 16,
    gap: 14,
  },
  heroCard: {
    borderRadius: 20,
    padding: 28,
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderColor: "rgba(0,212,170,0.15)",
  },
  shieldWrap: {
    marginBottom: 4,
  },
  shieldBg: {
    width: 76,
    height: 76,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(0,212,170,0.2)",
  },
  heroTitle: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
    color: "#F0F0F5",
    letterSpacing: -0.3,
  },
  heroSub: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: "#7777AA",
    textAlign: "center",
  },
  bigRow: {
    flexDirection: "row",
    gap: 12,
  },
  breakdownCard: {
    backgroundColor: "#0F0F1E",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#252540",
  },
  breakdownTitle: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    color: "#7777AA",
    textTransform: "uppercase",
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  shareBtn: {
    borderRadius: 14,
    overflow: "hidden",
  },
  shareBtnGrad: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 18,
    gap: 10,
  },
  shareBtnText: {
    fontSize: 16,
    fontFamily: "Inter_700Bold",
    color: "#000",
  },
  hint: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  hintText: {
    fontSize: 12,
    color: "#444466",
    fontFamily: "Inter_400Regular",
  },
  emptyHint: {
    alignItems: "center",
    gap: 10,
    paddingVertical: 24,
  },
  emptyHintTitle: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    color: "#444466",
  },
  emptyHintSub: {
    fontSize: 13,
    color: "#333355",
    fontFamily: "Inter_400Regular",
    textAlign: "center",
  },
});
