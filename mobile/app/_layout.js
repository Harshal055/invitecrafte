import React from "react";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";

export default function RootLayout() {
  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: "#F6F8F6" },
          headerTintColor: "#13201C",
          headerShadowVisible: false,
          contentStyle: { backgroundColor: "#F6F8F6" },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="auth" options={{ title: "Sign In" }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="editor/[id]" options={{ title: "Invitation Editor" }} />
        <Stack.Screen name="preview/[id]" options={{ title: "Guest Preview" }} />
      </Stack>
    </>
  );
}
