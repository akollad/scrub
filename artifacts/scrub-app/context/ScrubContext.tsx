import AsyncStorage from "@react-native-async-storage/async-storage";
import * as FileSystem from "expo-file-system";
import * as Haptics from "expo-haptics";
import * as ImageManipulator from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import * as Sharing from "expo-sharing";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { Alert, Platform } from "react-native";

const FREE_LIMIT = 3;
const STORAGE_KEY = "scrub_daily_usage";
const STATS_KEY = "scrub_lifetime_stats";

const DEFAULT_STATS: LifetimeStats = {
  totalCleaned: 0,
  totalGpsStripped: 0,
  totalDeviceStripped: 0,
  totalDateStripped: 0,
  totalBytesSaved: 0,
  firstCleanDate: null,
  lastCleanDate: null,
};

export interface ExifField {
  key: string;
  label: string;
  icon: string;
  value: string;
  isSensitive: boolean;
  isHidden?: boolean;
}

export interface SelectedImage {
  uri: string;
  width: number;
  height: number;
  fileName?: string;
  fileSize?: number;
}

export interface BlackoutRect {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface BatchItem {
  id: string;
  uri: string;
  fileName: string;
  fileSize?: number;
  purgedUri?: string;
  purgedFileSize?: number;
  status: "pending" | "purging" | "done" | "error";
}

export interface LifetimeStats {
  totalCleaned: number;
  totalGpsStripped: number;
  totalDeviceStripped: number;
  totalDateStripped: number;
  totalBytesSaved: number;
  firstCleanDate: string | null;
  lastCleanDate: string | null;
}

interface DailyUsage {
  date: string;
  count: number;
}

function todayString(): string {
  return new Date().toISOString().split("T")[0]!;
}

function parseExifToFields(exif: Record<string, unknown> | undefined | null): ExifField[] {
  const fields: ExifField[] = [];

  const lat = exif?.GPSLatitude as number | undefined;
  const lng = exif?.GPSLongitude as number | undefined;
  const latRef = (exif?.GPSLatitudeRef as string) ?? "N";
  const lngRef = (exif?.GPSLongitudeRef as string) ?? "E";

  if (lat !== undefined && lng !== undefined) {
    const latVal = latRef === "S" ? -lat : lat;
    const lngVal = lngRef === "W" ? -lng : lng;
    fields.push({
      key: "gps",
      label: "GPS Location",
      icon: "map-pin",
      value: `${latVal.toFixed(4)}, ${lngVal.toFixed(4)}`,
      isSensitive: true,
    });
  } else {
    fields.push({
      key: "gps",
      label: "GPS Location",
      icon: "map-pin",
      value: "Not embedded",
      isSensitive: false,
    });
  }

  const make = (exif?.Make as string) ?? "";
  const model = (exif?.Model as string) ?? "";
  const device = [make, model].filter(Boolean).join(" ") || "Unknown";
  fields.push({
    key: "device",
    label: "Device",
    icon: "camera",
    value: device,
    isSensitive: device !== "Unknown",
  });

  const dateRaw = (exif?.DateTimeOriginal as string) ?? (exif?.DateTime as string);
  if (dateRaw) {
    const normalized = dateRaw.replace(/^(\d{4}):(\d{2}):(\d{2})/, "$1-$2-$3");
    const d = new Date(normalized);
    const dateStr = isNaN(d.getTime())
      ? dateRaw
      : d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
    fields.push({
      key: "date",
      label: "Date Taken",
      icon: "calendar",
      value: dateStr,
      isSensitive: true,
    });
  } else {
    fields.push({
      key: "date",
      label: "Date Taken",
      icon: "calendar",
      value: "Unknown",
      isSensitive: false,
    });
  }

  const software = exif?.Software as string | undefined;
  if (software) {
    fields.push({
      key: "software",
      label: "Software",
      icon: "cpu",
      value: software,
      isSensitive: true,
    });
  }

  const hiddenMappings: Array<{ keys: string[]; label: string; icon: string }> = [
    { keys: ["LensModel", "LensInfo"], label: "Lens Model", icon: "aperture" },
    { keys: ["LensMake"], label: "Lens Maker", icon: "aperture" },
    { keys: ["BodySerialNumber", "SerialNumber"], label: "Camera Serial No.", icon: "hash" },
    { keys: ["CameraOwnerName", "OwnerName"], label: "Owner Name", icon: "user" },
    { keys: ["Artist"], label: "Photographer", icon: "user" },
    { keys: ["Copyright"], label: "Copyright", icon: "award" },
    { keys: ["ImageDescription"], label: "Image Description", icon: "file-text" },
    { keys: ["UserComment"], label: "User Comment", icon: "message-square" },
    { keys: ["HostComputer"], label: "Processing Computer", icon: "monitor" },
    { keys: ["ImageUniqueID"], label: "Unique Image ID", icon: "hash" },
    { keys: ["FocalLength"], label: "Focal Length", icon: "zoom-in" },
    { keys: ["Flash"], label: "Flash Info", icon: "zap" },
    { keys: ["MeteringMode"], label: "Metering Mode", icon: "sliders" },
    { keys: ["WhiteBalance"], label: "White Balance", icon: "sun" },
    { keys: ["ExposureTime", "ShutterSpeedValue"], label: "Exposure Time", icon: "clock" },
    { keys: ["FNumber", "ApertureValue"], label: "Aperture (f/stop)", icon: "aperture" },
    { keys: ["ISOSpeedRatings", "ISO"], label: "ISO Speed", icon: "sliders" },
  ];

  for (const mapping of hiddenMappings) {
    let value: string | undefined;
    for (const key of mapping.keys) {
      const raw = exif?.[key];
      if (raw !== undefined && raw !== null && String(raw).trim()) {
        value = String(raw).trim();
        break;
      }
    }
    if (value) {
      fields.push({
        key: mapping.keys[0]!,
        label: mapping.label,
        icon: mapping.icon,
        value,
        isSensitive: ["LensModel", "LensMake", "BodySerialNumber", "SerialNumber",
          "CameraOwnerName", "OwnerName", "Artist", "Copyright",
          "ImageDescription", "UserComment", "HostComputer", "ImageUniqueID"].includes(mapping.keys[0]!),
        isHidden: true,
      });
    }
  }

  return fields;
}

interface ScrubContextValue {
  lifetimeStats: LifetimeStats;
  selectedImage: SelectedImage | null;
  exifFields: ExifField[];
  isPurged: boolean;
  purgedImageUri: string | null;
  purgedFileSize: number | null;
  blackoutRects: BlackoutRect[];
  isPurging: boolean;
  dailyCount: number;
  isPro: boolean;
  pickImage: () => Promise<void>;
  purgeExif: () => Promise<void>;
  shareImage: () => Promise<void>;
  clearImage: () => void;
  setBlackoutRects: (rects: BlackoutRect[]) => void;
  showPaywall: boolean;
  setShowPaywall: (v: boolean) => void;
  purchasePro: () => Promise<void>;
  batchItems: BatchItem[];
  isBatchPurging: boolean;
  selectBatch: () => Promise<void>;
  purgeBatch: () => Promise<void>;
  shareBatchItem: (id: string) => Promise<void>;
  clearBatch: () => void;
}

const ScrubContext = createContext<ScrubContextValue | null>(null);

export function ScrubProvider({ children }: { children: React.ReactNode }) {
  const [selectedImage, setSelectedImage] = useState<SelectedImage | null>(null);
  const [exifFields, setExifFields] = useState<ExifField[]>([]);
  const [isPurged, setIsPurged] = useState(false);
  const [purgedImageUri, setPurgedImageUri] = useState<string | null>(null);
  const [purgedFileSize, setPurgedFileSize] = useState<number | null>(null);
  const [blackoutRects, setBlackoutRects] = useState<BlackoutRect[]>([]);
  const [isPurging, setIsPurging] = useState(false);
  const [dailyCount, setDailyCount] = useState(0);
  const [isPro] = useState(false);
  const [showPaywall, setShowPaywall] = useState(false);
  const [batchItems, setBatchItems] = useState<BatchItem[]>([]);
  const [isBatchPurging, setIsBatchPurging] = useState(false);
  const [lifetimeStats, setLifetimeStats] = useState<LifetimeStats>(DEFAULT_STATS);
  const tempFiles = useRef<string[]>([]);
  const dailyCountRef = useRef(dailyCount);

  useEffect(() => {
    loadDailyCount();
    loadLifetimeStats();
  }, []);

  const loadLifetimeStats = async () => {
    try {
      const raw = await AsyncStorage.getItem(STATS_KEY);
      if (raw) setLifetimeStats(JSON.parse(raw));
    } catch { /* ignore */ }
  };

  const saveLifetimeStats = async (next: LifetimeStats) => {
    setLifetimeStats(next);
    try {
      await AsyncStorage.setItem(STATS_KEY, JSON.stringify(next));
    } catch { /* ignore */ }
  };

  const recordClean = async (params: {
    gps?: boolean;
    device?: boolean;
    date?: boolean;
    bytesSaved?: number;
  }) => {
    const raw = await AsyncStorage.getItem(STATS_KEY);
    const current: LifetimeStats = raw ? JSON.parse(raw) : { ...DEFAULT_STATS };
    const today = todayString();
    const next: LifetimeStats = {
      totalCleaned: current.totalCleaned + 1,
      totalGpsStripped: current.totalGpsStripped + (params.gps ? 1 : 0),
      totalDeviceStripped: current.totalDeviceStripped + (params.device ? 1 : 0),
      totalDateStripped: current.totalDateStripped + (params.date ? 1 : 0),
      totalBytesSaved: current.totalBytesSaved + Math.max(0, params.bytesSaved ?? 0),
      firstCleanDate: current.firstCleanDate ?? today,
      lastCleanDate: today,
    };
    await saveLifetimeStats(next);
  };

  const loadDailyCount = async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) {
        const usage: DailyUsage = JSON.parse(raw);
        if (usage.date === todayString()) {
          setDailyCount(usage.count);
        } else {
          await AsyncStorage.setItem(
            STORAGE_KEY,
            JSON.stringify({ date: todayString(), count: 0 })
          );
          setDailyCount(0);
        }
      }
    } catch {
      // ignore
    }
  };

  const incrementDailyCount = async (): Promise<number> => {
    const newCount = dailyCount + 1;
    setDailyCount(newCount);
    await AsyncStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ date: todayString(), count: newCount })
    );
    return newCount;
  };

  const pickImage = useCallback(async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission needed", "Please allow access to your photo library.");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 1,
      exif: true,
    });

    if (result.canceled || !result.assets[0]) return;

    const asset = result.assets[0];
    setSelectedImage({
      uri: asset.uri,
      width: asset.width,
      height: asset.height,
      fileName: asset.fileName ?? undefined,
      fileSize: asset.fileSize ?? undefined,
    });

    const fields = parseExifToFields(
      asset.exif as Record<string, unknown> | undefined | null
    );
    setExifFields(fields);
    setIsPurged(false);
    setPurgedImageUri(null);
    setPurgedFileSize(null);
    setBlackoutRects([]);
  }, [dailyCount]);

  const purgeExif = useCallback(async () => {
    if (!selectedImage) return;

    if (!isPro && dailyCount >= FREE_LIMIT) {
      setShowPaywall(true);
      return;
    }

    setIsPurging(true);
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);

    try {
      const result = await ImageManipulator.manipulateAsync(
        selectedImage.uri,
        [],
        {
          format: ImageManipulator.SaveFormat.JPEG,
          compress: 0.95,
        }
      );

      tempFiles.current.push(result.uri);
      setPurgedImageUri(result.uri);
      setIsPurged(true);

      let purgedSizeBytes: number | null = null;
      try {
        const info = await FileSystem.getInfoAsync(result.uri);
        purgedSizeBytes = info.exists ? (info as { size?: number }).size ?? null : null;
        setPurgedFileSize(purgedSizeBytes);
      } catch {
        setPurgedFileSize(null);
      }

      await recordClean({
        gps: exifFields.find((f) => f.key === "gps")?.isSensitive ?? false,
        device: exifFields.find((f) => f.key === "device")?.isSensitive ?? false,
        date: exifFields.find((f) => f.key === "date")?.isSensitive ?? false,
        bytesSaved: (selectedImage.fileSize ?? 0) - (purgedSizeBytes ?? 0),
      });

      await incrementDailyCount();

      const purgedFields = exifFields.map((f) => ({
        ...f,
        value: f.isSensitive
          ? f.key === "gps"
            ? "Suppressed"
            : f.key === "device"
            ? "Anonymous"
            : f.key === "date"
            ? "Stripped"
            : "Removed"
          : f.value,
        isSensitive: false,
      }));
      setExifFields(purgedFields);

      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (err) {
      Alert.alert("Error", "Failed to purge metadata. Please try again.");
    } finally {
      setIsPurging(false);
    }
  }, [selectedImage, isPro, dailyCount, exifFields]);

  const shareImage = useCallback(async () => {
    const uri = purgedImageUri ?? selectedImage?.uri;
    if (!uri) return;

    if (Platform.OS === "web") {
      Alert.alert("Not supported", "Sharing is not available on web.");
      return;
    }

    try {
      const isAvailable = await Sharing.isAvailableAsync();
      if (!isAvailable) {
        Alert.alert("Not supported", "Sharing is not available on this device.");
        return;
      }
      await Sharing.shareAsync(uri, {
        mimeType: "image/jpeg",
        dialogTitle: "Share your secure image",
      });
    } catch {
      Alert.alert("Error", "Failed to share the image.");
    }
  }, [purgedImageUri, selectedImage]);

  const clearImage = useCallback(() => {
    setSelectedImage(null);
    setExifFields([]);
    setIsPurged(false);
    setPurgedImageUri(null);
    setPurgedFileSize(null);
    setBlackoutRects([]);
  }, []);

  const purchasePro = useCallback(async () => {
    Alert.alert(
      "RevenueCat Required",
      "Connect your RevenueCat account in the Replit integrations panel to enable purchases.",
      [{ text: "OK" }]
    );
  }, []);

  const selectBatch = useCallback(async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission needed", "Please allow access to your photo library.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 1,
      allowsMultipleSelection: true,
      selectionLimit: 20,
    });
    if (result.canceled || !result.assets.length) return;
    const items: BatchItem[] = result.assets.map((asset, i) => ({
      id: `${Date.now()}-${i}`,
      uri: asset.uri,
      fileName: asset.fileName ?? `photo_${i + 1}.jpg`,
      fileSize: asset.fileSize ?? undefined,
      status: "pending",
    }));
    setBatchItems((prev) => {
      const existingIds = new Set(prev.map((b) => b.uri));
      const fresh = items.filter((it) => !existingIds.has(it.uri));
      return [...prev, ...fresh];
    });
  }, []);

  const purgeBatch = useCallback(async () => {
    setIsBatchPurging(true);
    let localCount = dailyCountRef.current;

    setBatchItems((prev) =>
      prev.map((item) =>
        item.status === "pending" ? item : item
      )
    );

    const snapshot = batchItems.filter((b) => b.status === "pending");

    for (const item of snapshot) {
      if (!isPro && localCount >= FREE_LIMIT) break;

      setBatchItems((prev) =>
        prev.map((b) => (b.id === item.id ? { ...b, status: "purging" } : b))
      );

      try {
        const result = await ImageManipulator.manipulateAsync(item.uri, [], {
          format: ImageManipulator.SaveFormat.JPEG,
          compress: 0.95,
        });
        tempFiles.current.push(result.uri);

        let pSize: number | undefined;
        try {
          const info = await FileSystem.getInfoAsync(result.uri);
          pSize = info.exists ? (info as { size?: number }).size : undefined;
        } catch { /* ignore */ }

        localCount += 1;
        dailyCountRef.current = localCount;
        setDailyCount(localCount);
        await AsyncStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({ date: todayString(), count: localCount })
        );

        setBatchItems((prev) =>
          prev.map((b) =>
            b.id === item.id
              ? { ...b, status: "done", purgedUri: result.uri, purgedFileSize: pSize }
              : b
          )
        );
        await recordClean({ bytesSaved: (item.fileSize ?? 0) - (pSize ?? 0) });
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      } catch {
        setBatchItems((prev) =>
          prev.map((b) => (b.id === item.id ? { ...b, status: "error" } : b))
        );
      }
    }

    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setIsBatchPurging(false);
  }, [batchItems, isPro]);

  const shareBatchItem = useCallback(
    async (id: string) => {
      const item = batchItems.find((b) => b.id === id);
      const uri = item?.purgedUri ?? item?.uri;
      if (!uri) return;
      if (Platform.OS === "web") {
        Alert.alert("Not supported", "Sharing is not available on web.");
        return;
      }
      try {
        const isAvailable = await Sharing.isAvailableAsync();
        if (!isAvailable) return;
        await Sharing.shareAsync(uri, { mimeType: "image/jpeg", dialogTitle: "Share secure image" });
      } catch { /* ignore */ }
    },
    [batchItems]
  );

  const clearBatch = useCallback(() => {
    setBatchItems([]);
  }, []);

  useEffect(() => {
    dailyCountRef.current = dailyCount;
  }, [dailyCount]);

  return (
    <ScrubContext.Provider
      value={{
        lifetimeStats,
        selectedImage,
        exifFields,
        isPurged,
        purgedImageUri,
        purgedFileSize,
        blackoutRects,
        isPurging,
        dailyCount,
        isPro,
        pickImage,
        purgeExif,
        shareImage,
        clearImage,
        setBlackoutRects,
        showPaywall,
        setShowPaywall,
        purchasePro,
        batchItems,
        isBatchPurging,
        selectBatch,
        purgeBatch,
        shareBatchItem,
        clearBatch,
      }}
    >
      {children}
    </ScrubContext.Provider>
  );
}

export function useScrub() {
  const ctx = useContext(ScrubContext);
  if (!ctx) throw new Error("useScrub must be used within ScrubProvider");
  return ctx;
}
