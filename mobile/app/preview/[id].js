import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Linking,
  StyleSheet,
} from "react-native";
import { useLocalSearchParams } from "expo-router";
import { Navigation } from "lucide-react-native";
import { useMobileStore } from "../../src/store/useMobileStore";
import MobileInvitationCard from "../../src/components/MobileInvitationCard";

export default function MobilePreviewScreen() {
  const { id } = useLocalSearchParams();
  const events = useMobileStore((s) => s.events);
  const event = events.find((e) => e.id === id) || events[0];
  const [guestName, setGuestName] = useState("Amit");
  const [rsvp, setRsvp] = useState("accepted");

  if (!event) return null;

  return (
    <ScrollView style={styles.page} contentContainerStyle={{ padding: 18, paddingBottom: 40 }}>
      <View style={{ flexDirection: "row", gap: 8, marginBottom: 14 }}>
        {["Amit", "Sneha", "Rohit"].map((name) => (
          <TouchableOpacity
            key={name}
            onPress={() => setGuestName(name)}
            style={[
              styles.pill,
              guestName === name && { backgroundColor: "#4C1D95" },
            ]}
          >
            <Text style={[styles.pillText, guestName === name && { color: "#FFFFFF" }]}>
              Dear {name}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <MobileInvitationCard designData={event.designData} guestName={guestName} />

      <TouchableOpacity
        style={styles.mapsBtn}
        onPress={() => Linking.openURL(event.venue?.mapsUrl || event.venueMapsUrl || "https://maps.google.com")}
      >
        <Navigation size={16} color="#FFFFFF" />
        <Text style={styles.mapsText}>Open Directions in Google Maps</Text>
      </TouchableOpacity>

      <View style={styles.rsvpCard}>
        <Text style={styles.rsvpTitle}>Will you attend?</Text>
        <View style={{ flexDirection: "row", gap: 8, marginTop: 12 }}>
          {["accepted", "maybe", "declined"].map((status) => (
            <TouchableOpacity
              key={status}
              onPress={() => setRsvp(status)}
              style={[
                styles.rsvpBtn,
                rsvp === status && { backgroundColor: "#4C1D95", borderColor: "#4C1D95" },
              ]}
            >
              <Text
                style={{
                  color: rsvp === status ? "#FFFFFF" : "#1E1B2E",
                  fontWeight: "700",
                  textTransform: "capitalize",
                  fontSize: 12,
                }}
              >
                {status}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#FAF8F5" },
  pill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: "#F3EFE8",
  },
  pillText: { fontSize: 12, fontWeight: "700", color: "#1E1B2E" },
  mapsBtn: {
    marginTop: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#4C1D95",
    paddingVertical: 14,
    borderRadius: 16,
  },
  mapsText: { color: "#FFFFFF", fontWeight: "700", fontSize: 14 },
  rsvpCard: {
    marginTop: 16,
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: "#E6DFD3",
  },
  rsvpTitle: { fontFamily: "serif", fontSize: 24, fontWeight: "700", color: "#1E1B2E" },
  rsvpBtn: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E6DFD3",
    backgroundColor: "#FAF8F5",
  },
});
