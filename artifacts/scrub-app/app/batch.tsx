import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useCallback, useRef } from "react";
import {
  Animated,
  FlatList,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { BatchItem, useScrub } from "@/context/ScrubContext";

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function StatusIcon({ status }: { status: BatchItem["status"] }) {
  if (status === "done") return <Feather name="check-circle" size={18} color="#00D4AA" />;
  if (status === "error") return <Feather name="x-circle" size={18} color="#FF4B4B" />;
  if (status === "purging") return <Feather name="loader" size={18} color="#FF8C00" />;
  return <Feather name="clock" size={18} color="#444466" />;
}

function BatchRow({
  item,
  onShare,
}: {
  item: BatchItem;
  onShare: (id: string) => void;
}) {
  const reduction =
    item.fileSize && item.purgedFileSize
      ? ((item.fileSize - item.purgedFileSize) / item.fileSize) * 100
      : null;

  return (
    <View style={rowStyles.card}>
      <Image source={{ uri: item.uri }} style={rowStyles.thumb} resizeMode="cover" />
      <View style={rowStyles.info}>
        <Text style={rowStyles.name} numberOfLines={1}>
          {item.fileName}
        </Text>
        <View style={rowStyles.sizeRow}>
          {item.fileSize != null && (
            <Text style={rowStyles.sizeBefore}>{formatBytes(item.fileSize)}</Text>
          )}
          {item.purgedFileSize != null && (
            <>
              <Feather name="arrow-right" size={10} color="#444466" />
              <Text style={rowStyles.sizeAfter}>{formatBytes(item.purgedFileSize)}</Text>
            </>
          )}
          {reduction != null && (
            <View style={rowStyles.reductionBadge}>
              <Text style={rowStyles.reductionText}>-{reduction.toFixed(1)}%</Text>
            </View>
          )}
        </View>
        {item.status === "error" && (
          <Text style={rowStyles.errorText}>Failed — try again</Text>
        )}
      </View>
      <View style={rowStyles.rightCol}>
        <StatusIcon status={item.status} />
        {item.status === "done" && (
          <Pressable
            hitSlop={8}
            onPress={() => onShare(item.id)}
            style={rowStyles.shareBtn}
          >
            <Feather name="share-2" size={13} color="#00D4AA" />
          </Pressable>
        )}
      </View>
    </View>
  );
}

const rowStyles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#0F0F1E",
    borderRadius: 14,
    padding: 12,
    gap: 12,
    borderWidth: 1,
    borderColor: "#252540",
    marginBottom: 8,
  },
  thumb: {
    width: 56,
    height: 56,
    borderRadius: 10,
    backgroundColor: "#252540",
  },
  info: {
    flex: 1,
    gap: 4,
  },
  name: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    color: "#F0F0F5",
  },
  sizeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  sizeBefore: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    color: "#7777AA",
  },
  sizeAfter: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    color: "#00D4AA",
  },
  reductionBadge: {
    backgroundColor: "rgba(0,212,170,0.1)",
    borderRadius: 100,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  reductionText: {
    fontSize: 10,
    fontFamily: "Inter_700Bold",
    color: "#00D4AA",
  },
  errorText: {
    fontSize: 11,
    color: "#FF4B4B",
    fontFamily: "Inter_400Regular",
  },
  rightCol: {
    alignItems: "center",
    gap: 8,
  },
  shareBtn: {
    padding: 4,
  },
});

export default function BatchScreen() {
  const insets = useSafeAreaInsets();
  const {
    batchItems,
    isBatchPurging,
    selectBatch,
    purgeBatch,
    shareBatchItem,
    clearBatch,
    isPro,
    dailyCount,
  } = useScrub();

  const topPad = Platform.OS === "web" ? 60 : insets.top;
  const bottomPad = Platform.OS === "web" ? 24 : insets.bottom;

  const pendingCount = batchItems.filter((b) => b.status === "pending").length;
  const doneCount = batchItems.filter((b) => b.status === "done").length;
  const allDone = batchItems.length > 0 && doneCount === batchItems.length;
  const FREE_LIMIT = 3;
  const freeLeft = Math.max(0, FREE_LIMIT - dailyCount);
  const canPurgeCount = isPro ? pendingCount : Math.min(pendingCount, freeLeft);

  const handleClose = useCallback(() => {
    clearBatch();
    router.back();
  }, [clearBatch]);

  const handlePurge = useCallback(async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    await purgeBatch();
  }, [purgeBatch]);

  const progressRatio = batchItems.length > 0 ? doneCount / batchItems.length : 0;

  return (
    <View style={[styles.root, { paddingTop: topPad }]}>
      <View style={styles.header}>
        <View style={styles.logoRow}>
          <View style={styles.logoIcon}>
            <Feather name="layers" size={14} color="#00D4AA" />
          </View>
          <Text style={styles.headerTitle}>Batch Clean</Text>
        </View>
        <Pressable onPress={handleClose} hitSlop={12}>
          <Feather name="x" size={22} color="rgba(240,240,245,0.4)" />
        </Pressable>
      </View>

      {batchItems.length === 0 ? (
        <View style={styles.emptyState}>
          <View style={styles.emptyIconBg}>
            <LinearGradient
              colors={["rgba(0,212,170,0.15)", "rgba(0,212,170,0.04)"]}
              style={styles.emptyIconGrad}
            >
              <Feather name="layers" size={40} color="#00D4AA" />
            </LinearGradient>
          </View>
          <Text style={styles.emptyTitle}>Select multiple photos</Text>
          <Text style={styles.emptySubtitle}>
            Pick up to 20 photos at once. Scrub will strip EXIF metadata from each one.
          </Text>
          {!isPro && (
            <View style={styles.limitNote}>
              <Feather name="info" size={12} color="#7777AA" />
              <Text style={styles.limitNoteText}>
                {freeLeft} free {freeLeft === 1 ? "cleaning" : "cleanings"} remaining today
              </Text>
            </View>
          )}
          <Pressable style={({ pressed }) => [styles.selectBtn, { opacity: pressed ? 0.8 : 1 }]} onPress={selectBatch}>
            <LinearGradient
              colors={["#00D4AA", "#00A87E"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.selectBtnGrad}
            >
              <Feather name="image" size={18} color="#000" />
              <Text style={styles.selectBtnText}>Select Photos</Text>
            </LinearGradient>
          </Pressable>
        </View>
      ) : (
        <>
          <View style={styles.statsBar}>
            <Text style={styles.statsText}>
              {batchItems.length} photo{batchItems.length !== 1 ? "s" : ""}
            </Text>
            {batchItems.length > 0 && (
              <Text style={styles.statsProgress}>
                {doneCount}/{batchItems.length} cleaned
              </Text>
            )}
            <Pressable onPress={selectBatch} style={styles.addMoreBtn}>
              <Feather name="plus" size={13} color="#00D4AA" />
              <Text style={styles.addMoreText}>Add more</Text>
            </Pressable>
          </View>

          {isBatchPurging || doneCount > 0 ? (
            <View style={styles.progressWrap}>
              <View style={styles.progressTrack}>
                <Animated.View
                  style={[
                    styles.progressFill,
                    { width: `${progressRatio * 100}%` },
                  ]}
                />
              </View>
              <Text style={styles.progressLabel}>
                {allDone ? "All done!" : isBatchPurging ? "Purging..." : `${doneCount} of ${batchItems.length}`}
              </Text>
            </View>
          ) : null}

          <FlatList
            data={batchItems}
            keyExtractor={(item) => item.id}
            contentContainerStyle={[styles.list, { paddingBottom: bottomPad + 120 }]}
            showsVerticalScrollIndicator={false}
            renderItem={({ item }) => (
              <BatchRow item={item} onShare={shareBatchItem} />
            )}
          />

          <View style={[styles.footer, { paddingBottom: bottomPad + 16 }]}>
            {!allDone ? (
              <Pressable
                style={({ pressed }) => [
                  styles.purgeBtn,
                  { opacity: pressed || isBatchPurging ? 0.8 : 1 },
                ]}
                onPress={handlePurge}
                disabled={isBatchPurging || pendingCount === 0}
              >
                <View style={styles.purgeBtnInner}>
                  <Feather
                    name={isBatchPurging ? "loader" : "trash-2"}
                    size={18}
                    color="#FF4B4B"
                  />
                  <Text style={styles.purgeBtnText}>
                    {isBatchPurging
                      ? "Purging..."
                      : `Purge ${canPurgeCount} Photo${canPurgeCount !== 1 ? "s" : ""}`}
                  </Text>
                </View>
                {!isPro && canPurgeCount < pendingCount && (
                  <Text style={styles.limitWarning}>
                    {freeLeft} of {pendingCount} (daily limit)
                  </Text>
                )}
              </Pressable>
            ) : (
              <View style={styles.allDoneBanner}>
                <Feather name="shield" size={16} color="#00D4AA" />
                <Text style={styles.allDoneText}>All photos cleaned — share individually above</Text>
              </View>
            )}
          </View>
        </>
      )}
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
  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
    gap: 16,
  },
  emptyIconBg: {
    marginBottom: 8,
  },
  emptyIconGrad: {
    width: 88,
    height: 88,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(0, 212, 170, 0.2)",
  },
  emptyTitle: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
    color: "#F0F0F5",
    letterSpacing: -0.3,
    textAlign: "center",
  },
  emptySubtitle: {
    fontSize: 14,
    color: "#7777AA",
    textAlign: "center",
    fontFamily: "Inter_400Regular",
    lineHeight: 22,
  },
  limitNote: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(119,119,170,0.08)",
    borderRadius: 100,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  limitNoteText: {
    fontSize: 12,
    color: "#7777AA",
    fontFamily: "Inter_500Medium",
  },
  selectBtn: {
    width: "100%",
    borderRadius: 14,
    overflow: "hidden",
    marginTop: 4,
  },
  selectBtnGrad: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 18,
    gap: 10,
  },
  selectBtnText: {
    fontSize: 16,
    fontFamily: "Inter_700Bold",
    color: "#000",
  },
  statsBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    marginBottom: 12,
    gap: 8,
  },
  statsText: {
    flex: 1,
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    color: "#F0F0F5",
  },
  statsProgress: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    color: "#7777AA",
  },
  addMoreBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 100,
    backgroundColor: "rgba(0,212,170,0.08)",
    borderWidth: 1,
    borderColor: "rgba(0,212,170,0.2)",
  },
  addMoreText: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    color: "#00D4AA",
  },
  progressWrap: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    marginBottom: 14,
    gap: 12,
  },
  progressTrack: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#252540",
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    backgroundColor: "#00D4AA",
    borderRadius: 2,
  },
  progressLabel: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    color: "#00D4AA",
    minWidth: 56,
    textAlign: "right",
  },
  list: {
    paddingHorizontal: 16,
  },
  footer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    paddingTop: 12,
    backgroundColor: "#070710",
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "#252540",
  },
  purgeBtn: {
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: "rgba(255,75,75,0.4)",
    backgroundColor: "rgba(255,75,75,0.06)",
  },
  purgeBtnInner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 18,
    gap: 10,
  },
  purgeBtnText: {
    fontSize: 16,
    fontFamily: "Inter_700Bold",
    color: "#FF4B4B",
    letterSpacing: 0.3,
  },
  limitWarning: {
    textAlign: "center",
    fontSize: 11,
    color: "#FF8C00",
    fontFamily: "Inter_500Medium",
    paddingBottom: 10,
  },
  allDoneBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "rgba(0,212,170,0.08)",
    borderRadius: 14,
    paddingVertical: 18,
    borderWidth: 1,
    borderColor: "rgba(0,212,170,0.2)",
  },
  allDoneText: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    color: "#00D4AA",
  },
});
