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

export interface ExifField {
  key: string;
  label: string;
  icon: string;
  value: string;
  isSensitive: boolean;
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

  return fields;
}

interface ScrubContextValue {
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
  const tempFiles = useRef<string[]>([]);

  useEffect(() => {
    loadDailyCount();
  }, []);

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

      try {
        const info = await FileSystem.getInfoAsync(result.uri);
        setPurgedFileSize(info.exists ? (info as { size?: number }).size ?? null : null);
      } catch {
        setPurgedFileSize(null);
      }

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

  return (
    <ScrubContext.Provider
      value={{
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
