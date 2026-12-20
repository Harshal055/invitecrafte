import React from "react";
import { Tabs } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Home, Sparkles, Users, User } from "lucide-react-native";

export default function TabsLayout() {
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: "#0B5D4E",
        tabBarInactiveTintColor: "#6B7A73",
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: "700",
          marginTop: 2,
        },
        tabBarStyle: {
          backgroundColor: "#FFFFFF",
          borderTopColor: "#D9E0DB",
          borderTopWidth: 1,
          height: 76 + insets.bottom,
          paddingBottom: 10 + insets.bottom,
          paddingTop: 8,
          shadowColor: "#13201C",
          shadowOpacity: 0.08,
          shadowRadius: 16,
          shadowOffset: { width: 0, height: -4 },
          elevation: 10,
        },
        headerStyle: { backgroundColor: "#F6F8F6" },
        headerTitleStyle: {
          fontWeight: "700",
          fontSize: 22,
          color: "#13201C",
        },
        headerTintColor: "#13201C",
        headerShadowVisible: false,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Events",
          headerTitle: "InviteCraft",
          tabBarIcon: ({ color, size }) => <Home color={color} size={size - 1} />,
        }}
      />
      <Tabs.Screen
        name="templates"
        options={{
          title: "Templates",
          headerTitle: "Templates",
          tabBarIcon: ({ color, size }) => <Sparkles color={color} size={size - 1} />,
        }}
      />
      <Tabs.Screen
        name="guests"
        options={{
          title: "Guests",
          headerTitle: "Guests and check-in",
          tabBarIcon: ({ color, size }) => <Users color={color} size={size - 1} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          headerTitle: "Account and plan",
          tabBarIcon: ({ color, size }) => <User color={color} size={size - 1} />,
        }}
      />
    </Tabs>
  );
}
