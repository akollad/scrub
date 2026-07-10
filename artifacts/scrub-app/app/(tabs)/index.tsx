import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import * as Print from "expo-print";
import { router } from "expo-router";
import * as Sharing from "expo-sharing";
import React, { useEffect, useRef, useState } from "react";
import {
  Alert,
  Animated,
  Dimensions,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { generateProofCardHtml } from "@/lib/proofCard";

import { ScrubSplashAnimation } from "@/components/ScrubSplashAnimation";
import { useScrub } from "@/context/ScrubContext";
import { useColors } from "@/hooks/useColors";

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function FileSizeCard({
  originalSize,
  purgedSize,
}: {
  originalSize: number;
  purgedSize: number;
}) {
  const reduction = originalSize > 0 ? ((originalSize - purgedSize) / originalSize) * 100 : 0;
  const purgedRatio = originalSize > 0 ? purgedSize / originalSize : 1;
  const barAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(barAnim, {
      toValue: 1,
      duration: 700,
      useNativeDriver: false,
    }).start();
  }, []);

  const isSmaller = purgedSize < originalSize;

  return (
    <View style={sizeStyles.card}>
      <View style={sizeStyles.header}>
        <Feather name="file" size={13} color="#7777AA" />
        <Text style={sizeStyles.title}>File Size Reduction</Text>
        <View style={[sizeStyles.badge, { backgroundColor: isSmaller ? "rgba(0,212,170,0.12)" : "rgba(119,119,170,0.1)" }]}>
          <Text style={[sizeStyles.badgeText, { color: isSmaller ? "#00D4AA" : "#7777AA" }]}>
            {isSmaller ? `-${reduction.toFixed(1)}%` : "~same"}
          </Text>
        </View>
      </View>

      <View style={sizeStyles.barTrack}>
        <View style={sizeStyles.barLabelRow}>
          <Text style={sizeStyles.barLabelBefore}>Before</Text>
          <Text style={sizeStyles.barLabelAfter}>After</Text>
        </View>
        <View style={sizeStyles.track}>
          <View style={[sizeStyles.trackFull]} />
          <Animated.View
            style={[
              sizeStyles.trackPurged,
              {
                width: barAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: ["100%", `${Math.max(purgedRatio * 100, 8)}%`],
                }),
              },
            ]}
          />
        </View>
      </View>

      <View style={sizeStyles.sizeRow}>
        <View style={sizeStyles.sizeCol}>
          <Text style={sizeStyles.sizeLabel}>ORIGINAL</Text>
          <Text style={sizeStyles.sizeValue}>{formatBytes(originalSize)}</Text>
        </View>
        <Feather name="arrow-right" size={14} color="#444466" />
        <View style={[sizeStyles.sizeCol, { alignItems: "flex-end" }]}>
          <Text style={sizeStyles.sizeLabel}>CLEANED</Text>
          <Text style={[sizeStyles.sizeValue, { color: "#00D4AA" }]}>{formatBytes(purgedSize)}</Text>
        </View>
      </View>
    </View>
  );
}

const sizeStyles = StyleSheet.create({
  card: {
    backgroundColor: "#0F0F1E",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "rgba(0,212,170,0.15)",
    gap: 12,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  title: {
    flex: 1,
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    color: "#7777AA",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  badge: {
    borderRadius: 100,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  badgeText: {
    fontSize: 11,
    fontFamily: "Inter_700Bold",
    letterSpacing: 0.3,
  },
  barTrack: {
    gap: 4,
  },
  barLabelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  barLabelBefore: {
    fontSize: 10,
    color: "#444466",
    fontFamily: "Inter_400Regular",
  },
  barLabelAfter: {
    fontSize: 10,
    color: "#00D4AA",
    fontFamily: "Inter_400Regular",
  },
  track: {
    height: 6,
    borderRadius: 3,
    backgroundColor: "rgba(255,75,75,0.15)",
    overflow: "hidden",
    position: "relative",
  },
  trackFull: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    right: 0,
    backgroundColor: "rgba(255,75,75,0.3)",
    borderRadius: 3,
  },
  trackPurged: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    backgroundColor: "#00D4AA",
    borderRadius: 3,
  },
  sizeRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sizeCol: {
    gap: 2,
  },
  sizeLabel: {
    fontSize: 10,
    color: "#444466",
    fontFamily: "Inter_500Medium",
    letterSpacing: 0.5,
  },
  sizeValue: {
    fontSize: 15,
    fontFamily: "Inter_700Bold",
    color: "#F0F0F5",
  },
});

const { width: SCREEN_W } = Dimensions.get("window");
const IMAGE_MAX_H = 260;

function MetadataRow({
  icon,
  label,
  value,
  isSensitive,
  isPurged,
  isHidden,
}: {
  icon: string;
  label: string;
  value: string;
  isSensitive: boolean;
  isPurged: boolean;
  isHidden?: boolean;
}) {
  const isRisk = isSensitive && !isPurged;
  const color = isRisk
    ? isHidden ? "#FF8C00" : "#FF4B4B"
    : isPurged && isSensitive ? "#00D4AA"
    : "#7777AA";
  const iconBg = isRisk
    ? isHidden ? "rgba(255,140,0,0.1)" : "rgba(255,75,75,0.1)"
    : isPurged && isSensitive ? "rgba(0,212,170,0.1)"
    : "rgba(119,119,170,0.08)";

  return (
    <View style={metaStyles.row}>
      <View style={[metaStyles.iconWrap, { backgroundColor: iconBg }]}>
        <Feather name={icon as any} size={14} color={color} />
      </View>
      <View style={metaStyles.rowContent}>
        <Text style={metaStyles.rowLabel}>{label}</Text>
        <Text style={[metaStyles.rowValue, { color }]} numberOfLines={1}>
          {value}
        </Text>
      </View>
      {isRisk && !isHidden && <View style={metaStyles.alertDot} />}
      {isRisk && isHidden && (
        <View style={metaStyles.warnDot}>
          <Feather name="alert-circle" size={13} color="#FF8C00" />
        </View>
      )}
      {isPurged && isSensitive && (
        <Feather name="check-circle" size={14} color="#00D4AA" />
      )}
    </View>
  );
}

const metaStyles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 10,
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
  rowContent: {
    flex: 1,
  },
  rowLabel: {
    fontSize: 11,
    color: "#7777AA",
    fontFamily: "Inter_500Medium",
    letterSpacing: 0.3,
    textTransform: "uppercase",
    marginBottom: 1,
  },
  rowValue: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
  },
  alertDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#FF4B4B",
  },
  warnDot: {
    alignItems: "center",
    justifyContent: "center",
  },
});

const hiddenStyles = StyleSheet.create({
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 11,
    paddingHorizontal: 10,
    marginTop: 4,
    marginBottom: 2,
    borderRadius: 10,
    backgroundColor: "rgba(255,140,0,0.06)",
    borderWidth: 1,
    borderColor: "rgba(255,140,0,0.18)",
  },
  toggleLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  warnIcon: {
    width: 26,
    height: 26,
    borderRadius: 7,
    backgroundColor: "rgba(255,140,0,0.14)",
    alignItems: "center",
    justifyContent: "center",
  },
  warnIconSafe: {
    backgroundColor: "rgba(0,212,170,0.1)",
  },
  toggleLabel: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    color: "#FF8C00",
    letterSpacing: 0.2,
  },
  toggleSub: {
    fontSize: 10,
    fontFamily: "Inter_500Medium",
    color: "rgba(255,140,0,0.65)",
    marginTop: 1,
  },
});

export default function HomeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const {
    selectedImage,
    exifFields,
    isPurged,
    isPurging,
    purgedImageUri,
    purgedFileSize,
    dailyCount,
    isPro,
    lifetimeStats,
    pickImage,
    purgeExif,
    shareImage,
    clearImage,
    setShowPaywall,
  } = useScrub();

  const scanAnim = useRef(new Animated.Value(0)).current;
  const fadeIn = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (selectedImage) {
      Animated.timing(fadeIn, { toValue: 1, duration: 300, useNativeDriver: true }).start();
    } else {
      fadeIn.setValue(0);
    }
  }, [selectedImage]);

  useEffect(() => {
    if (isPurging) {
      scanAnim.setValue(0);
      Animated.loop(
        Animated.sequence([
          Animated.timing(scanAnim, { toValue: 1, duration: 900, useNativeDriver: true }),
          Animated.timing(scanAnim, { toValue: 0, duration: 0, useNativeDriver: true }),
        ]),
        { iterations: 3 }
      ).start();
    } else {
      scanAnim.setValue(0);
    }
  }, [isPurging]);

  const [showHiddenFields, setShowHiddenFields] = useState(false);

  const primaryFields = exifFields.filter((f) => !f.isHidden);
  const hiddenFields = exifFields.filter((f) => f.isHidden);
  const hiddenSensitiveCount = hiddenFields.filter((f) => f.isSensitive && !isPurged).length;

  const [sharingProof, setSharingProof] = useState(false);

  const shareProofCard = async () => {
    if (!exifFields.length || sharingProof) return;
    setSharingProof(true);
    try {
      const html = generateProofCardHtml(
        exifFields,
        selectedImage?.fileName ?? "photo.jpg",
        new Date()
      );
      if (Platform.OS === "web") {
        await Print.printAsync({ html });
      } else {
        const { uri } = await Print.printToFileAsync({ html });
        const canShare = await Sharing.isAvailableAsync();
        if (canShare) {
          await Sharing.shareAsync(uri, {
            mimeType: "application/pdf",
            dialogTitle: "Share Proof Card",
            UTI: "com.adobe.pdf",
          });
        } else {
          Alert.alert("Saved", "Proof card saved to files.");
        }
      }
    } catch {
      Alert.alert("Error", "Could not generate proof card.");
    } finally {
      setSharingProof(false);
    }
  };

  const freeLeft = Math.max(0, 3 - dailyCount);
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  if (!selectedImage) {
    return (
      <View style={[styles.root, { backgroundColor: "#070710" }]}>
        <View style={[styles.emptyHeader, { paddingTop: topPad + 8 }]}>
          <View style={styles.logoRow}>
            <View style={styles.logoIcon}>
              <Feather name="shield" size={16} color="#00D4AA" />
            </View>
            <Text style={styles.logoText}>SCRUB</Text>
          </View>
          <View style={styles.headerRight}>
            {lifetimeStats.totalCleaned > 0 && (
              <Pressable onPress={() => router.push("/report")} hitSlop={12}>
                <Feather name="bar-chart-2" size={20} color="rgba(240,240,245,0.4)" />
              </Pressable>
            )}
            {!isPro && (
              <Pressable style={styles.proBadge} onPress={() => setShowPaywall(true)}>
                <Text style={styles.proBadgeText}>{freeLeft} free left</Text>
              </Pressable>
            )}
          </View>
        </View>

        <View style={styles.emptyBody}>
          <LinearGradient
            colors={["rgba(59,123,255,0.10)", "transparent"]}
            style={styles.emptyGlow}
          />
          <View style={styles.emptyIconWrap}>
            <LinearGradient
              colors={["rgba(59,123,255,0.18)", "rgba(155,62,255,0.06)"]}
              style={styles.emptyIconBg}
            >
              <Feather name="shield" size={48} color="#5B6EFF" />
            </LinearGradient>
          </View>
          <Text style={styles.emptyTitle}>Privacy Guard</Text>
          <Text style={styles.emptySubtitle}>
            Strip hidden GPS, device, and timestamp data{"\n"}from your photos before sharing.
          </Text>

          <View style={styles.pillRow}>
            {["GPS", "Device", "Date", "Software"].map((tag) => (
              <View key={tag} style={styles.pill}>
                <Text style={styles.pillText}>{tag}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={[styles.emptyFooter, { paddingBottom: bottomPad + 24 }]}>
          <Pressable
            style={({ pressed }) => [styles.pickBtn, { opacity: pressed ? 0.85 : 1 }]}
            onPress={pickImage}
          >
            <LinearGradient
              colors={["#3B7BFF", "#7B42FF", "#9B3EFF"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.pickBtnGradient}
            >
              <Feather name="image" size={18} color="#fff" />
              <Text style={styles.pickBtnText}>Select Photo</Text>
            </LinearGradient>
          </Pressable>
          <Pressable
            style={({ pressed }) => [styles.batchBtn, { opacity: pressed ? 0.7 : 1 }]}
            onPress={() => router.push("/batch")}
          >
            <Feather name="layers" size={15} color="#7777AA" />
            <Text style={styles.batchBtnText}>Batch Clean Multiple Photos</Text>
          </Pressable>
          <Text style={styles.emptyHint}>
            {isPro ? "Pro — unlimited cleanings" : `${freeLeft} of 3 free cleanings remaining today`}
          </Text>
        </View>
      </View>
    );
  }

  const sensitiveCount = primaryFields.filter((f) => f.isSensitive && !isPurged).length;

  return (
    <View style={[styles.root, { backgroundColor: "#070710" }]}>
      <View style={[styles.header, { paddingTop: topPad + 8 }]}>
        <View style={styles.logoRow}>
          <View style={styles.logoIcon}>
            <Feather name="shield" size={14} color="#00D4AA" />
          </View>
          <Text style={styles.logoText}>SCRUB</Text>
        </View>
        <View style={styles.headerRight}>
          {!isPro && (
            <Pressable style={styles.proBadge} onPress={() => setShowPaywall(true)}>
              <Text style={styles.proBadgeText}>{freeLeft} free left</Text>
            </Pressable>
          )}
          <Pressable onPress={clearImage} hitSlop={12}>
            <Feather name="x" size={20} color="rgba(240,240,245,0.4)" />
          </Pressable>
        </View>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: bottomPad + 24 }]}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View style={[styles.imageCard, { opacity: fadeIn }]}>
          <Image
            source={{ uri: selectedImage.uri }}
            style={styles.imagePreview}
            resizeMode="cover"
          />
          {blackoutRectsOverlay()}
          {isPurging && (
            <Animated.View
              style={[
                styles.scanLine,
                {
                  transform: [
                    {
                      translateY: scanAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0, IMAGE_MAX_H],
                      }),
                    },
                  ],
                },
              ]}
            />
          )}
          {isPurged && (
            <View style={styles.purgedBadge}>
              <Feather name="check" size={12} color="#000" />
              <Text style={styles.purgedBadgeText}>PURGED</Text>
            </View>
          )}
          {!isPurged && sensitiveCount > 0 && (
            <View style={styles.alertBadge}>
              <Feather name="alert-triangle" size={12} color="#000" />
              <Text style={styles.alertBadgeText}>{sensitiveCount} risk{sensitiveCount !== 1 ? "s" : ""} found</Text>
            </View>
          )}
        </Animated.View>

        <View style={styles.metaCard}>
          <View style={styles.metaHeader}>
            <Text style={styles.metaTitle}>
              {isPurged ? "Metadata Purged" : "Detected Metadata"}
            </Text>
            {!isPurged && sensitiveCount > 0 && (
              <View style={styles.riskChip}>
                <Text style={styles.riskChipText}>{sensitiveCount} sensitive</Text>
              </View>
            )}
            {isPurged && (
              <View style={styles.safeChip}>
                <Feather name="shield" size={11} color="#00D4AA" />
                <Text style={styles.safeChipText}>Safe to share</Text>
              </View>
            )}
          </View>

          {primaryFields.map((field) => (
            <MetadataRow
              key={field.key}
              icon={field.icon}
              label={field.label}
              value={field.value}
              isSensitive={field.isSensitive}
              isPurged={isPurged}
            />
          ))}

          {hiddenFields.length > 0 && (
            <TouchableOpacity
              onPress={() => setShowHiddenFields((v) => !v)}
              activeOpacity={0.7}
              style={hiddenStyles.toggleRow}
            >
              <View style={hiddenStyles.toggleLeft}>
                <View style={[hiddenStyles.warnIcon, isPurged && hiddenStyles.warnIconSafe]}>
                  <Feather
                    name={isPurged ? "shield" : "alert-circle"}
                    size={13}
                    color={isPurged ? "#00D4AA" : "#FF8C00"}
                  />
                </View>
                <View>
                  <Text style={[hiddenStyles.toggleLabel, isPurged && { color: "#00D4AA" }]}>
                    {isPurged
                      ? `${hiddenFields.length} additional fields purged`
                      : `${hiddenFields.length} hidden field${hiddenFields.length !== 1 ? "s" : ""} detected`}
                  </Text>
                  {!isPurged && hiddenSensitiveCount > 0 && (
                    <Text style={hiddenStyles.toggleSub}>
                      {hiddenSensitiveCount} additional risk{hiddenSensitiveCount !== 1 ? "s" : ""}
                    </Text>
                  )}
                </View>
              </View>
              <Feather
                name={showHiddenFields ? "chevron-up" : "chevron-down"}
                size={15}
                color="#FF8C00"
              />
            </TouchableOpacity>
          )}

          {showHiddenFields && hiddenFields.map((field) => (
            <MetadataRow
              key={field.key}
              icon={field.icon}
              label={field.label}
              value={field.value}
              isSensitive={field.isSensitive}
              isPurged={isPurged}
              isHidden
            />
          ))}
        </View>

        {isPurged && selectedImage?.fileSize != null && purgedFileSize != null && (
          <FileSizeCard
            originalSize={selectedImage.fileSize}
            purgedSize={purgedFileSize}
          />
        )}

        <View style={styles.actions}>
          {!isPurged ? (
            <Pressable
              style={({ pressed }) => [
                styles.purgeBtn,
                { opacity: pressed || isPurging ? 0.8 : 1 },
              ]}
              onPress={purgeExif}
              disabled={isPurging}
            >
              <LinearGradient
                colors={["#3B7BFF", "#7B42FF", "#9B3EFF"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.purgeBtnInner}
              >
                <Feather
                  name={isPurging ? "loader" : "trash-2"}
                  size={18}
                  color="#fff"
                />
                <Text style={styles.purgeBtnText}>
                  {isPurging ? "Purging..." : "Purge All Data"}
                </Text>
              </LinearGradient>
            </Pressable>
          ) : null}

          {isPurged && (
            <Pressable
              style={({ pressed }) => [styles.shareBtn, { opacity: pressed ? 0.85 : 1 }]}
              onPress={shareImage}
            >
              <LinearGradient
                colors={["#3B7BFF", "#7B42FF", "#9B3EFF"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.shareBtnGradient}
              >
                <Feather name="share-2" size={18} color="#fff" />
                <Text style={styles.shareBtnText}>Share Secure Image</Text>
              </LinearGradient>
            </Pressable>
          )}

          {isPurged && purgedImageUri && (
            <Pressable
              style={({ pressed }) => [styles.compareBtn, { opacity: pressed ? 0.8 : 1 }]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                router.push("/compare");
              }}
            >
              <Feather name="columns" size={15} color="#9999CC" />
              <Text style={styles.compareBtnText}>Compare Photos</Text>
              <Feather name="chevron-right" size={14} color="#9999CC" />
            </Pressable>
          )}

          {isPurged && (
            <Pressable
              style={({ pressed }) => [
                styles.proofBtn,
                { opacity: pressed || sharingProof ? 0.75 : 1 },
              ]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                shareProofCard();
              }}
              disabled={sharingProof}
            >
              <Feather
                name={sharingProof ? "loader" : "file-text"}
                size={15}
                color="#00D4AA"
              />
              <Text style={styles.proofBtnText}>
                {sharingProof ? "Generating..." : "Export Proof Card"}
              </Text>
              <Feather name="share" size={13} color="#00D4AA" />
            </Pressable>
          )}

          {isPurged && (
            <Pressable
              style={({ pressed }) => [styles.reportLink, { opacity: pressed ? 0.7 : 1 }]}
              onPress={() => router.push("/report")}
            >
              <Feather name="bar-chart-2" size={14} color="#7777AA" />
              <Text style={styles.reportLinkText}>View Privacy Report</Text>
              <Feather name="chevron-right" size={13} color="#444466" />
            </Pressable>
          )}

          <Pressable
            style={({ pressed }) => [styles.editBtn, { opacity: pressed ? 0.7 : 1 }]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              router.push("/editor");
            }}
          >
            <Feather name="edit-2" size={15} color="#7777AA" />
            <Text style={styles.editBtnText}>Edit Visual</Text>
          </Pressable>
        </View>
      </ScrollView>

      {isPurging && (
        <View style={styles.purgeOverlay}>
          <ScrubSplashAnimation size={190} isPurging />
          <Text style={styles.purgeOverlayTitle}>Purging Metadata</Text>
          <Text style={styles.purgeOverlaySubtitle}>
            Stripping GPS, device identity & timestamps…
          </Text>
        </View>
      )}
    </View>
  );
}

function blackoutRectsOverlay() {
  return null;
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  emptyHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 8,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  headerRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  logoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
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
  logoText: {
    fontSize: 15,
    fontFamily: "Inter_700Bold",
    color: "#F0F0F5",
    letterSpacing: 3,
  },
  proBadge: {
    backgroundColor: "rgba(255,75,75,0.12)",
    borderRadius: 100,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: "rgba(255,75,75,0.25)",
  },
  proBadgeText: {
    fontSize: 11,
    color: "#FF8C00",
    fontFamily: "Inter_600SemiBold",
  },
  emptyBody: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
  },
  emptyGlow: {
    position: "absolute",
    top: -80,
    left: "50%",
    marginLeft: -150,
    width: 300,
    height: 300,
    borderRadius: 150,
  },
  emptyIconWrap: {
    marginBottom: 28,
  },
  emptyIconBg: {
    width: 96,
    height: 96,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(0, 212, 170, 0.2)",
  },
  emptyTitle: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    color: "#F0F0F5",
    letterSpacing: -0.5,
    marginBottom: 12,
    textAlign: "center",
  },
  emptySubtitle: {
    fontSize: 14,
    color: "#7777AA",
    textAlign: "center",
    fontFamily: "Inter_400Regular",
    lineHeight: 22,
    marginBottom: 24,
  },
  pillRow: {
    flexDirection: "row",
    gap: 8,
    flexWrap: "wrap",
    justifyContent: "center",
  },
  pill: {
    backgroundColor: "rgba(255,75,75,0.08)",
    borderRadius: 100,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: "rgba(255,75,75,0.2)",
  },
  pillText: {
    fontSize: 11,
    color: "#FF8C00",
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 0.5,
  },
  emptyFooter: {
    paddingHorizontal: 24,
    alignItems: "center",
    gap: 12,
  },
  pickBtn: {
    width: "100%",
    borderRadius: 14,
    overflow: "hidden",
  },
  pickBtnGradient: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 18,
    gap: 10,
  },
  pickBtnText: {
    fontSize: 16,
    fontFamily: "Inter_700Bold",
    color: "#000",
  },
  batchBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    paddingVertical: 13,
    paddingHorizontal: 20,
    borderRadius: 12,
    backgroundColor: "rgba(119,119,170,0.06)",
    borderWidth: 1,
    borderColor: "#252540",
    width: "100%",
  },
  batchBtnText: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
    color: "#7777AA",
  },
  emptyHint: {
    fontSize: 12,
    color: "#444466",
    fontFamily: "Inter_400Regular",
  },
  scrollContent: {
    paddingHorizontal: 16,
    gap: 14,
  },
  imageCard: {
    borderRadius: 18,
    overflow: "hidden",
    height: IMAGE_MAX_H,
    backgroundColor: "#0F0F1E",
    position: "relative",
  },
  imagePreview: {
    width: "100%",
    height: "100%",
  },
  scanLine: {
    position: "absolute",
    left: 0,
    right: 0,
    height: 2,
    backgroundColor: "#00D4AA",
    shadowColor: "#00D4AA",
    shadowOpacity: 1,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 0 },
  },
  purgedBadge: {
    position: "absolute",
    top: 12,
    right: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#00D4AA",
    borderRadius: 100,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  purgedBadgeText: {
    fontSize: 10,
    fontFamily: "Inter_700Bold",
    color: "#000",
    letterSpacing: 1,
  },
  alertBadge: {
    position: "absolute",
    top: 12,
    right: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#FF4B4B",
    borderRadius: 100,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  alertBadgeText: {
    fontSize: 10,
    fontFamily: "Inter_700Bold",
    color: "#000",
    letterSpacing: 0.5,
  },
  metaCard: {
    backgroundColor: "#0F0F1E",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#252540",
  },
  metaHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  metaTitle: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    color: "#F0F0F5",
    letterSpacing: 0.5,
  },
  riskChip: {
    backgroundColor: "rgba(255,75,75,0.12)",
    borderRadius: 100,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  riskChipText: {
    fontSize: 11,
    color: "#FF4B4B",
    fontFamily: "Inter_600SemiBold",
  },
  safeChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(0,212,170,0.1)",
    borderRadius: 100,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  safeChipText: {
    fontSize: 11,
    color: "#8B9FFF",
    fontFamily: "Inter_600SemiBold",
  },
  actions: {
    gap: 10,
  },
  purgeBtn: {
    borderRadius: 14,
    overflow: "hidden",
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
    color: "#fff",
    letterSpacing: 0.3,
  },
  shareBtn: {
    borderRadius: 14,
    overflow: "hidden",
  },
  shareBtnGradient: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 18,
    gap: 10,
  },
  shareBtnText: {
    fontSize: 16,
    fontFamily: "Inter_700Bold",
    color: "#fff",
  },
  editBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: "rgba(119,119,170,0.08)",
    borderWidth: 1,
    borderColor: "#252540",
  },
  editBtnText: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
    color: "#7777AA",
  },
  compareBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 13,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(153,153,204,0.25)",
    backgroundColor: "rgba(153,153,204,0.06)",
  },
  compareBtnText: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
    color: "#9999CC",
    flex: 1,
    textAlign: "center",
  },
  proofBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: "rgba(0,212,170,0.35)",
    backgroundColor: "rgba(0,212,170,0.06)",
  },
  proofBtnText: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    color: "#00D4AA",
    letterSpacing: 0.2,
  },
  purgeOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(7,7,16,0.93)",
    alignItems: "center",
    justifyContent: "center",
    gap: 0,
  },
  purgeOverlayTitle: {
    marginTop: 28,
    fontSize: 18,
    fontFamily: "Inter_700Bold",
    color: "#F0F0F5",
    letterSpacing: 0.5,
  },
  purgeOverlaySubtitle: {
    marginTop: 8,
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: "#7777AA",
    textAlign: "center",
    paddingHorizontal: 40,
    lineHeight: 20,
  },
  reportLink: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    paddingVertical: 12,
    borderRadius: 10,
  },
  reportLinkText: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    color: "#7777AA",
  },
});
