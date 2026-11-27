import React from "react";
import { Tabs } from "expo-router";
import { Home, Sparkles, Users, User } from "lucide-react-native";

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: "#4C1D95",
        tabBarInactiveTintColor: "#8A829D",
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: "700",
          marginTop: 2,
        },
        tabBarStyle: {
          backgroundColor: "#FFFFFF",
          borderTopColor: "#EDE7DC",
          borderTopWidth: 1,
          height: 68,
          paddingBottom: 10,
          paddingTop: 8,
          shadowColor: "#1E1B2E",
          shadowOpacity: 0.08,
          shadowRadius: 16,
          shadowOffset: { width: 0, height: -4 },
          elevation: 10,
        },
        headerStyle: { backgroundColor: "#FAF8F5" },
        headerTitleStyle: {
          fontFamily: "serif",
          fontWeight: "700",
          fontSize: 22,
          color: "#1E1B2E",
        },
        headerTintColor: "#1E1B2E",
        headerShadowVisible: false,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Studio",
          headerTitle: "InviteCraft AI",
          tabBarIcon: ({ color, size }) => <Home color={color} size={size - 1} />,
        }}
      />
      <Tabs.Screen
        name="templates"
        options={{
          title: "AI Create",
          headerTitle: "AI Studio & Templates",
          tabBarIcon: ({ color, size }) => <Sparkles color={color} size={size - 1} />,
        }}
      />
      <Tabs.Screen
        name="guests"
        options={{
          title: "Guests",
          headerTitle: "Guests & Gate Check-In",
          tabBarIcon: ({ color, size }) => <Users color={color} size={size - 1} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          headerTitle: "Account & Plan",
          tabBarIcon: ({ color, size }) => <User color={color} size={size - 1} />,
        }}
      />
    </Tabs>
  );
}
