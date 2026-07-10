import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from "@expo-google-fonts/inter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import React, { useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { ScrubSplashAnimation } from "@/components/ScrubSplashAnimation";

import { ErrorBoundary } from "@/components/ErrorBoundary";
import { ScrubProvider } from "@/context/ScrubContext";

SplashScreen.preventAutoHideAsync();

const loadingStyles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#070710",
    alignItems: "center",
    justifyContent: "center",
    gap: 0,
  },
  wordmark: {
    marginTop: 28,
    fontSize: 22,
    color: "#F0F0F5",
    letterSpacing: 6,
    fontWeight: "800",
  },
  tagline: {
    marginTop: 6,
    fontSize: 13,
    color: "rgba(91,110,255,0.70)",
    letterSpacing: 1.5,
  },
});

const queryClient = new QueryClient();

function RootLayoutNav() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="editor" options={{ headerShown: false, presentation: "modal" }} />
      <Stack.Screen name="paywall" options={{ headerShown: false, presentation: "modal" }} />
      <Stack.Screen name="batch" options={{ headerShown: false, presentation: "modal" }} />
      <Stack.Screen name="report" options={{ headerShown: false, presentation: "modal" }} />
      <Stack.Screen name="compare" options={{ headerShown: false, presentation: "modal" }} />
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) {
    return (
      <View style={loadingStyles.root}>
        <ScrubSplashAnimation size={210} />
        <Text style={loadingStyles.wordmark}>SCRUB</Text>
        <Text style={loadingStyles.tagline}>Privacy Guard</Text>
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <ErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <GestureHandlerRootView style={{ flex: 1 }}>
            <KeyboardProvider>
              <ScrubProvider>
                <RootLayoutNav />
              </ScrubProvider>
            </KeyboardProvider>
          </GestureHandlerRootView>
        </QueryClientProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}
