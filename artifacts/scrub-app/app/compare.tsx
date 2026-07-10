import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useRef } from "react";
import {
  Animated,
  Dimensions,
  Image,
  PanResponder,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useScrub } from "@/context/ScrubContext";

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get("window");
const HANDLE_SIZE = 50;
const IMAGE_H = SCREEN_H * 0.60;
const HANDLE_TOP = IMAGE_H / 2 - HANDLE_SIZE / 2;
const MIN_X = 50;
const MAX_X = SCREEN_W - 50;

export default function CompareScreen() {
  const { selectedImage, purgedImageUri, exifFields, isPurged } = useScrub();
  const insets = useSafeAreaInsets();

  const dividerX = useRef(new Animated.Value(SCREEN_W / 2)).current;
  const startX = useRef(SCREEN_W / 2);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderMove: (_, gs) => {
        const next = Math.max(MIN_X, Math.min(MAX_X, startX.current + gs.dx));
        dividerX.setValue(next);
      },
      onPanResponderRelease: (_, gs) => {
        startX.current = Math.max(MIN_X, Math.min(MAX_X, startX.current + gs.dx));
      },
    })
  ).current;

  const topPad = Platform.OS === "web" ? 60 : insets.top;

  if (!selectedImage || !purgedImageUri) {
    router.back();
    return null;
  }

  const purgedCount = exifFields.filter((f) => f.isSensitive && isPurged).length;

  return (
    <View style={[styles.root, { paddingTop: topPad }]}>
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          style={({ pressed }) => [styles.backBtn, { opacity: pressed ? 0.7 : 1 }]}
        >
          <Feather name="arrow-left" size={20} color="#F0F0F5" />
        </Pressable>
        <Text style={styles.headerTitle}>Before · After</Text>
        <View style={{ width: 44 }} />
      </View>

      <View style={styles.labelsRow}>
        <View style={styles.labelBad}>
          <Feather name="alert-triangle" size={10} color="#FF4B4B" />
          <Text style={styles.labelBadText}>ORIGINAL</Text>
        </View>
        <View style={styles.labelGood}>
          <Feather name="shield" size={10} color="#00D4AA" />
          <Text style={styles.labelGoodText}>CLEAN</Text>
        </View>
      </View>

      <View style={[styles.imageContainer, { height: IMAGE_H }]}>
        <Image
          source={{ uri: selectedImage.uri }}
          style={StyleSheet.absoluteFill}
          resizeMode="contain"
        />

        <Animated.View style={[styles.cleanClip, { width: dividerX }]}>
          <Image
            source={{ uri: purgedImageUri }}
            style={{ width: SCREEN_W, height: IMAGE_H }}
            resizeMode="contain"
          />
        </Animated.View>

        <View style={styles.originalWatermark}>
          <Text style={styles.watermarkText}>ORIGINAL</Text>
        </View>
        <View style={styles.cleanWatermark}>
          <Text style={[styles.watermarkText, { color: "rgba(0,212,170,0.30)" }]}>CLEAN</Text>
        </View>

        <Animated.View style={[styles.dividerLine, { left: dividerX }]} />

        <Animated.View
          style={[styles.handle, { left: dividerX, top: HANDLE_TOP }]}
          {...panResponder.panHandlers}
        >
          <Feather name="chevron-left" size={15} color="#070710" />
          <View style={styles.handleDivider} />
          <Feather name="chevron-right" size={15} color="#070710" />
        </Animated.View>
      </View>

      <Text style={styles.hint}>← Drag the handle to compare →</Text>

      <View style={styles.statsCard}>
        <View style={styles.statsHeader}>
          <Feather name="check-circle" size={15} color="#00D4AA" />
          <Text style={styles.statsTitle}>Verification Summary</Text>
        </View>
        <View style={styles.statsDivider} />
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={styles.statNum}>{purgedCount}</Text>
            <Text style={styles.statLabel}>Fields Removed</Text>
          </View>
          <View style={styles.statSep} />
          <View style={styles.statItem}>
            <Feather name="eye" size={20} color="#00D4AA" />
            <Text style={styles.statLabel}>Same Visual</Text>
          </View>
          <View style={styles.statSep} />
          <View style={styles.statItem}>
            <Feather name="map-pin" size={20} color="#00D4AA" />
            <Text style={styles.statLabel}>GPS Gone</Text>
          </View>
        </View>
      </View>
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
    paddingHorizontal: 16,
    paddingBottom: 10,
  },
  backBtn: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#0F0F1E",
    borderRadius: 11,
    borderWidth: 1,
    borderColor: "#1E1E3A",
  },
  headerTitle: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    color: "#F0F0F5",
    letterSpacing: 0.5,
  },
  labelsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  labelBad: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(255,75,75,0.1)",
    borderRadius: 6,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: "rgba(255,75,75,0.2)",
  },
  labelBadText: {
    fontSize: 10,
    fontFamily: "Inter_700Bold",
    color: "#FF4B4B",
    letterSpacing: 1,
  },
  labelGood: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(0,212,170,0.1)",
    borderRadius: 6,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: "rgba(0,212,170,0.2)",
  },
  labelGoodText: {
    fontSize: 10,
    fontFamily: "Inter_700Bold",
    color: "#00D4AA",
    letterSpacing: 1,
  },
  imageContainer: {
    width: SCREEN_W,
    backgroundColor: "#080815",
    overflow: "hidden",
  },
  cleanClip: {
    position: "absolute",
    top: 0,
    left: 0,
    bottom: 0,
    overflow: "hidden",
  },
  originalWatermark: {
    position: "absolute",
    right: 14,
    bottom: 14,
  },
  cleanWatermark: {
    position: "absolute",
    left: 14,
    bottom: 14,
  },
  watermarkText: {
    fontSize: 11,
    fontFamily: "Inter_700Bold",
    color: "rgba(255,75,75,0.30)",
    letterSpacing: 2,
  },
  dividerLine: {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: 2,
    backgroundColor: "rgba(255,255,255,0.9)",
    marginLeft: -1,
  },
  handle: {
    position: "absolute",
    marginLeft: -HANDLE_SIZE / 2,
    width: HANDLE_SIZE,
    height: HANDLE_SIZE,
    borderRadius: HANDLE_SIZE / 2,
    backgroundColor: "white",
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 0,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.35,
    shadowRadius: 5,
    elevation: 6,
  },
  handleDivider: {
    width: 1.5,
    height: 18,
    backgroundColor: "#CCC",
    marginHorizontal: 2,
  },
  hint: {
    textAlign: "center",
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    color: "#3A3A5A",
    marginTop: 12,
    letterSpacing: 0.5,
  },
  statsCard: {
    margin: 16,
    marginTop: 14,
    backgroundColor: "#0F0F1E",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#1E1E38",
    overflow: "hidden",
  },
  statsHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  statsTitle: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    color: "#F0F0F5",
  },
  statsDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: "#1E1E38",
  },
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 16,
  },
  statItem: {
    flex: 1,
    alignItems: "center",
    gap: 4,
  },
  statNum: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
    color: "#00D4AA",
  },
  statLabel: {
    fontSize: 11,
    fontFamily: "Inter_500Medium",
    color: "#7777AA",
    textAlign: "center",
  },
  statSep: {
    width: 1,
    height: 36,
    backgroundColor: "#1E1E38",
  },
});
