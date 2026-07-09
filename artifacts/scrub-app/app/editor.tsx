import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useRef, useState } from "react";
import {
  Image,
  LayoutChangeEvent,
  PanResponder,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { BlackoutRect, useScrub } from "@/context/ScrubContext";

interface DrawingRect {
  startX: number;
  startY: number;
  endX: number;
  endY: number;
}

function rectFromPoints(d: DrawingRect): { x: number; y: number; width: number; height: number } {
  const x = Math.min(d.startX, d.endX);
  const y = Math.min(d.startY, d.endY);
  const width = Math.abs(d.endX - d.startX);
  const height = Math.abs(d.endY - d.startY);
  return { x, y, width, height };
}

export default function EditorScreen() {
  const insets = useSafeAreaInsets();
  const { selectedImage, purgedImageUri, blackoutRects, setBlackoutRects } = useScrub();

  const [canvasLayout, setCanvasLayout] = useState({ width: 0, height: 0, x: 0, y: 0 });
  const [localRects, setLocalRects] = useState<BlackoutRect[]>(blackoutRects);
  const [drawing, setDrawing] = useState<DrawingRect | null>(null);
  const containerRef = useRef<View>(null);

  const imageUri = purgedImageUri ?? selectedImage?.uri;
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (_, gesture) => {
        const startX = gesture.x0 - canvasLayout.x;
        const startY = gesture.y0 - canvasLayout.y;
        setDrawing({ startX, startY, endX: startX, endY: startY });
      },
      onPanResponderMove: (_, gesture) => {
        setDrawing((prev) => {
          if (!prev) return null;
          return {
            ...prev,
            endX: gesture.moveX - canvasLayout.x,
            endY: gesture.moveY - canvasLayout.y,
          };
        });
      },
      onPanResponderRelease: () => {
        setDrawing((prev) => {
          if (!prev) return null;
          const rect = rectFromPoints(prev);
          if (rect.width > 10 && rect.height > 10) {
            const id = Date.now().toString() + Math.random().toString(36).slice(2, 7);
            setLocalRects((r) => [...r, { id, ...rect }]);
          }
          return null;
        });
      },
    })
  ).current;

  const handleCanvasLayout = (e: LayoutChangeEvent) => {
    if (containerRef.current) {
      containerRef.current.measure((x, y, width, height, pageX, pageY) => {
        setCanvasLayout({ x: pageX, y: pageY, width, height });
      });
    } else {
      const { x, y, width, height } = e.nativeEvent.layout;
      setCanvasLayout({ x, y, width, height });
    }
  };

  const handleUndo = () => {
    setLocalRects((r) => r.slice(0, -1));
  };

  const handleDone = () => {
    setBlackoutRects(localRects);
    router.back();
  };

  const handleCancel = () => {
    router.back();
  };

  const currentDrawingRect = drawing ? rectFromPoints(drawing) : null;

  return (
    <View style={[styles.root, { paddingTop: topPad, paddingBottom: bottomPad }]}>
      <View style={styles.header}>
        <Pressable style={styles.headerBtn} onPress={handleCancel}>
          <Text style={styles.headerBtnText}>Cancel</Text>
        </Pressable>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>BLACKOUT</Text>
          <Text style={styles.headerSub}>Draw to hide sensitive areas</Text>
        </View>
        <Pressable style={styles.headerBtn} onPress={handleDone}>
          <View style={styles.doneBtn}>
            <Feather name="check" size={16} color="#000" />
          </View>
        </Pressable>
      </View>

      <View style={styles.canvasWrapper}>
        <View
          ref={containerRef}
          style={styles.canvas}
          onLayout={handleCanvasLayout}
          {...panResponder.panHandlers}
        >
          {imageUri ? (
            <Image
              source={{ uri: imageUri }}
              style={styles.image}
              resizeMode="contain"
            />
          ) : (
            <View style={styles.noImage}>
              <Feather name="image" size={40} color="rgba(255,255,255,0.2)" />
            </View>
          )}

          {localRects.map((rect) => (
            <View
              key={rect.id}
              style={[
                styles.blackoutRect,
                { left: rect.x, top: rect.y, width: rect.width, height: rect.height },
              ]}
            />
          ))}

          {currentDrawingRect && currentDrawingRect.width > 0 && currentDrawingRect.height > 0 && (
            <View
              style={[
                styles.drawingRect,
                {
                  left: currentDrawingRect.x,
                  top: currentDrawingRect.y,
                  width: currentDrawingRect.width,
                  height: currentDrawingRect.height,
                },
              ]}
            />
          )}
        </View>
      </View>

      <View style={styles.toolbar}>
        <Pressable
          style={[styles.toolBtn, localRects.length === 0 && styles.toolBtnDisabled]}
          onPress={handleUndo}
          disabled={localRects.length === 0}
        >
          <Feather name="corner-up-left" size={18} color={localRects.length === 0 ? "#444466" : "#F0F0F5"} />
          <Text style={[styles.toolBtnText, localRects.length === 0 && styles.toolBtnTextDisabled]}>
            Undo
          </Text>
        </Pressable>

        <View style={styles.toolCenter}>
          <View style={styles.dot} />
          <Text style={styles.toolHint}>
            {localRects.length === 0
              ? "Draw rectangles to hide sensitive content"
              : `${localRects.length} region${localRects.length === 1 ? "" : "s"} hidden`}
          </Text>
        </View>

        <Pressable
          style={[styles.toolBtn, localRects.length === 0 && styles.toolBtnDisabled]}
          onPress={() => setLocalRects([])}
          disabled={localRects.length === 0}
        >
          <Feather name="trash-2" size={18} color={localRects.length === 0 ? "#444466" : "#FF4B4B"} />
          <Text style={[styles.toolBtnText, localRects.length === 0 && styles.toolBtnTextDisabled]}>
            Clear
          </Text>
        </Pressable>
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
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  headerBtn: {
    width: 56,
    alignItems: "center",
  },
  headerBtnText: {
    color: "rgba(240,240,245,0.5)",
    fontSize: 15,
    fontFamily: "Inter_400Regular",
  },
  headerCenter: {
    flex: 1,
    alignItems: "center",
  },
  headerTitle: {
    color: "#F0F0F5",
    fontSize: 13,
    fontFamily: "Inter_700Bold",
    letterSpacing: 2,
  },
  headerSub: {
    color: "rgba(240,240,245,0.35)",
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    marginTop: 2,
  },
  doneBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#00D4AA",
    alignItems: "center",
    justifyContent: "center",
  },
  canvasWrapper: {
    flex: 1,
    margin: 12,
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: "#0F0F1E",
  },
  canvas: {
    flex: 1,
  },
  image: {
    flex: 1,
    width: "100%",
    height: "100%",
  },
  noImage: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  blackoutRect: {
    position: "absolute",
    backgroundColor: "#000000",
  },
  drawingRect: {
    position: "absolute",
    backgroundColor: "rgba(0,0,0,0.7)",
    borderWidth: 2,
    borderColor: "#00D4AA",
    borderStyle: "dashed",
  },
  toolbar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 16,
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: "#252540",
  },
  toolBtn: {
    alignItems: "center",
    gap: 4,
    width: 56,
  },
  toolBtnDisabled: {
    opacity: 0.4,
  },
  toolBtnText: {
    fontSize: 11,
    color: "#F0F0F5",
    fontFamily: "Inter_400Regular",
  },
  toolBtnTextDisabled: {
    color: "#444466",
  },
  toolCenter: {
    flex: 1,
    alignItems: "center",
    gap: 6,
    flexDirection: "row",
    justifyContent: "center",
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#00D4AA",
  },
  toolHint: {
    fontSize: 12,
    color: "rgba(240,240,245,0.4)",
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    flex: 1,
  },
});
