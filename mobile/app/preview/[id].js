import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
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
  const { events, syncStatus, syncFromServer } = useMobileStore();
  const event = events.find((e) => e.id === id);
  const [guestName, setGuestName] = useState("Amit");
  const [rsvp, setRsvp] = useState("accepted");

  // Opened directly: load the saved version first, so edits never start from the built-in sample
  useEffect(() => {
    if (syncStatus === "idle") syncFromServer();
  }, [syncStatus, syncFromServer]);

  if (syncStatus === "idle") {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#F6F8F6" }}>
        <ActivityIndicator color="#0B5D4E" />
      </View>
    );
  }

  if (!event) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 24, backgroundColor: "#F6F8F6" }}>
        <Text style={{ fontSize: 20, fontWeight: "700", color: "#13201C" }}>Invitation not found</Text>
        <Text style={{ marginTop: 6, fontSize: 14, color: "#55645D", textAlign: "center" }}>
          It may have been deleted, or it belongs to another account.
        </Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.page} contentContainerStyle={{ padding: 18, paddingBottom: 40 }}>
      <View style={{ flexDirection: "row", gap: 8, marginBottom: 14 }}>
        {["Amit", "Sneha", "Rohit"].map((name) => (
          <TouchableOpacity
            key={name}
            onPress={() => setGuestName(name)}
            style={[
              styles.pill,
              guestName === name && { backgroundColor: "#0B5D4E" },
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
                rsvp === status && { backgroundColor: "#0B5D4E", borderColor: "#0B5D4E" },
              ]}
            >
              <Text
                style={{
                  color: rsvp === status ? "#FFFFFF" : "#13201C",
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
  page: { flex: 1, backgroundColor: "#F6F8F6" },
  pill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: "#EBEFEC",
  },
  pillText: { fontSize: 12, fontWeight: "700", color: "#13201C" },
  mapsBtn: {
    marginTop: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#0B5D4E",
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
    borderColor: "#D9E0DB",
  },
  rsvpTitle: { fontSize: 24, fontWeight: "700", color: "#13201C" },
  rsvpBtn: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#D9E0DB",
    backgroundColor: "#F6F8F6",
  },
});
