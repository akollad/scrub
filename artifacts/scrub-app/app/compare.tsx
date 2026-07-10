import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useEffect } from "react";
import {
  Dimensions,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useScrub } from "@/context/ScrubContext";

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get("window");
const HANDLE_SIZE = 52;
const IMAGE_H = Math.round(SCREEN_H * 0.56);
const HANDLE_TOP = IMAGE_H / 2 - HANDLE_SIZE / 2;
const MIN_X = 24;
const MAX_X = SCREEN_W - 24;

export default function CompareScreen() {
  const { selectedImage, purgedImageUri, exifFields, isPurged } = useScrub();
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 60 : insets.top;

  const dividerX = useSharedValue(SCREEN_W * 0.78);
  const savedX = useSharedValue(SCREEN_W * 0.78);

  useEffect(() => {
    const t = setTimeout(() => {
      dividerX.value = withSpring(SCREEN_W / 2, { damping: 20, stiffness: 90 });
    }, 450);
    return () => clearTimeout(t);
  }, []);

  const panGesture = Gesture.Pan()
    .onStart(() => {
      savedX.value = dividerX.value;
    })
    .onUpdate((e) => {
      dividerX.value = Math.max(MIN_X, Math.min(MAX_X, savedX.value + e.translationX));
    });

  const cleanClipStyle = useAnimatedStyle(() => ({
    width: dividerX.value,
  }));

  const dividerLineStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: dividerX.value - 1.5 }],
  }));

  const handleStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: dividerX.value - HANDLE_SIZE / 2 }],
  }));

  if (!selectedImage || !purgedImageUri) {
    router.back();
    return null;
  }

  const purgedCount = exifFields.filter((f) => f.isSensitive && isPurged).length;
  const hiddenCount = exifFields.filter((f) => f.isHidden && f.isSensitive && isPurged).length;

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
        <Text style={styles.hintInline}>← drag anywhere →</Text>
        <View style={styles.labelGood}>
          <Feather name="shield" size={10} color="#00D4AA" />
          <Text style={styles.labelGoodText}>CLEAN</Text>
        </View>
      </View>

      <GestureDetector gesture={panGesture}>
        <View style={[styles.imageContainer, { height: IMAGE_H }]} collapsable={false}>
          <Image
            source={{ uri: selectedImage.uri }}
            style={StyleSheet.absoluteFill}
            resizeMode="contain"
          />

          <Animated.View style={[styles.cleanClip, cleanClipStyle]}>
            <Image
              source={{ uri: purgedImageUri }}
              style={{ width: SCREEN_W, height: IMAGE_H }}
              resizeMode="contain"
            />
          </Animated.View>

          <View style={styles.watermarkOriginal} pointerEvents="none">
            <Text style={styles.watermarkTextOriginal}>ORIGINAL</Text>
          </View>
          <View style={styles.watermarkClean} pointerEvents="none">
            <Text style={styles.watermarkTextClean}>CLEAN</Text>
          </View>

          <Animated.View style={[styles.dividerLine, dividerLineStyle]} pointerEvents="none" />

          <Animated.View style={[styles.handleWrap, handleStyle]} pointerEvents="none">
            <Feather name="chevron-left" size={15} color="#1A1A2E" />
            <View style={styles.handleBar} />
            <Feather name="chevron-right" size={15} color="#1A1A2E" />
          </Animated.View>
        </View>
      </GestureDetector>

      <View style={styles.statsCard}>
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={styles.statNum}>{purgedCount}</Text>
            <Text style={styles.statLabel}>Fields{"\n"}Removed</Text>
          </View>
          <View style={styles.statSep} />
          <View style={styles.statItem}>
            {hiddenCount > 0 ? (
              <Text style={[styles.statNum, { color: "#FF8C00" }]}>{hiddenCount}</Text>
            ) : (
              <Feather name="check" size={22} color="#00D4AA" />
            )}
            <Text style={styles.statLabel}>Hidden{"\n"}Fields</Text>
          </View>
          <View style={styles.statSep} />
          <View style={styles.statItem}>
            <Feather name="eye" size={22} color="#00D4AA" />
            <Text style={styles.statLabel}>Same{"\n"}Visual</Text>
          </View>
          <View style={styles.statSep} />
          <View style={styles.statItem}>
            <Feather name="map-pin" size={22} color="#00D4AA" />
            <Text style={styles.statLabel}>GPS{"\n"}Removed</Text>
          </View>
        </View>
      </View>

      <View style={styles.infoRow}>
        <Feather name="info" size={12} color="#444466" />
        <Text style={styles.infoText}>
          Visually identical — all metadata stripped. Safe to share.
        </Text>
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
    alignItems: "center",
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
  hintInline: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    color: "#3A3A5A",
    letterSpacing: 0.3,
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
    backgroundColor: "#07070F",
    overflow: "hidden",
  },
  cleanClip: {
    position: "absolute",
    top: 0,
    left: 0,
    bottom: 0,
    overflow: "hidden",
  },
  watermarkOriginal: {
    position: "absolute",
    right: 12,
    bottom: 12,
  },
  watermarkClean: {
    position: "absolute",
    left: 12,
    bottom: 12,
  },
  watermarkTextOriginal: {
    fontSize: 10,
    fontFamily: "Inter_700Bold",
    color: "rgba(255,75,75,0.22)",
    letterSpacing: 2,
  },
  watermarkTextClean: {
    fontSize: 10,
    fontFamily: "Inter_700Bold",
    color: "rgba(0,212,170,0.22)",
    letterSpacing: 2,
  },
  dividerLine: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    width: 3,
    backgroundColor: "rgba(255,255,255,0.92)",
  },
  handleWrap: {
    position: "absolute",
    top: HANDLE_TOP,
    left: 0,
    width: HANDLE_SIZE,
    height: HANDLE_SIZE,
    borderRadius: HANDLE_SIZE / 2,
    backgroundColor: "white",
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.4,
    shadowRadius: 6,
    elevation: 8,
  },
  handleBar: {
    width: 1.5,
    height: 16,
    backgroundColor: "#CCC",
    marginHorizontal: 3,
  },
  statsCard: {
    marginHorizontal: 16,
    marginTop: 16,
    backgroundColor: "#0F0F1E",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#1E1E38",
    overflow: "hidden",
  },
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 18,
  },
  statItem: {
    flex: 1,
    alignItems: "center",
    gap: 5,
  },
  statNum: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
    color: "#00D4AA",
  },
  statLabel: {
    fontSize: 10,
    fontFamily: "Inter_500Medium",
    color: "#7777AA",
    textAlign: "center",
    lineHeight: 14,
  },
  statSep: {
    width: 1,
    height: 36,
    backgroundColor: "#1E1E38",
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 20,
    marginTop: 12,
  },
  infoText: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    color: "#3A3A5A",
    letterSpacing: 0.2,
  },
});
