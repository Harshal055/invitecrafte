import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Linking,
  StyleSheet,
} from "react-native";
import { UserPlus, MessageCircle, ExternalLink, Lock, Globe, ScanLine } from "lucide-react-native";
import { buildWhatsAppShareUrl } from "../../../packages/design-engine";
import { useMobileStore } from "../../src/store/useMobileStore";
import { PUBLIC_WEB_ORIGIN, mobileApi } from "../../src/services/api";

export default function GuestsScreen() {
  const {
    events,
    guests,
    syncFromServer,
    addGuest,
    markShared,
    setEventAccessMode,
  } = useMobileStore();

  useEffect(() => {
    syncFromServer();
  }, [syncFromServer]);

  const activeEvent = events[0];
  const eventGuests = guests.filter((g) => g.eventId === activeEvent?.id);
  const accessMode = activeEvent?.accessMode || "private";
  const singleLinkUrl = `${PUBLIC_WEB_ORIGIN}/e/${activeEvent?.slug || activeEvent?.id || "rahul-priya"}`;

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [passCode, setPassCode] = useState("");
  const [checkInResult, setCheckInResult] = useState(null);

  async function handleAdd() {
    if (!name.trim() || !activeEvent) return;
    await addGuest(activeEvent.id, name, phone);
    setName("");
    setPhone("");
  }

  async function handleGateCheckIn() {
    if (!passCode.trim() || !activeEvent) return;
    const res = await mobileApi.checkInGuest(activeEvent.id, passCode);
    setCheckInResult(res);
    setPassCode("");
    syncFromServer();
  }

  function handleShareWhatsApp(guest) {
    const inviteUrl = `${PUBLIC_WEB_ORIGIN}/i/${guest.token}`;
    const url = buildWhatsAppShareUrl({
      guestName: guest.name.split(" ")[0],
      hostTitle: activeEvent.designData.fields.headline,
      inviteUrl,
      phone: guest.phone,
    });
    markShared(guest.id);
    Linking.openURL(url);
  }

  function handleShareSingleLink() {
    const msg =
      accessMode === "private"
        ? `You're invited to ${activeEvent?.title}! Enter your mobile number here to unlock your private invitation:\n${singleLinkUrl}`
        : `You're invited to ${activeEvent?.title}! Open this link and enter your name & number to get your personal animated invitation:\n${singleLinkUrl}`;
    Linking.openURL(`https://wa.me/?text=${encodeURIComponent(msg)}`);
  }

  function handleOpenAnimatedInvite(guest) {
    Linking.openURL(`${PUBLIC_WEB_ORIGIN}/i/${guest.token}`);
  }

  return (
    <ScrollView style={styles.page} contentContainerStyle={{ padding: 18, paddingBottom: 32 }}>
      <Text style={styles.kicker}>LIVE PERSONALIZED SHARING</Text>
      <Text style={styles.title}>{activeEvent?.title || "Event Guests"}</Text>

      {/* Quick Gate Pass Verification */}
      {activeEvent && (
        <View style={styles.gateCard}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <ScanLine size={15} color="#4C1D95" />
            <Text style={styles.modeHeading}>Venue Gate Pass Check-In</Text>
          </View>
          <View style={{ flexDirection: "row", gap: 8, marginTop: 10 }}>
            <TextInput
              value={passCode}
              onChangeText={setPassCode}
              placeholder="Pass code (e.g. IC-AMIT-01)"
              autoCapitalize="characters"
              style={[styles.input, { flex: 1, marginBottom: 0 }]}
            />
            <TouchableOpacity style={styles.verifyBtn} onPress={handleGateCheckIn}>
              <Text style={styles.waText}>Check In</Text>
            </TouchableOpacity>
          </View>
          {checkInResult && (
            <Text
              style={{
                marginTop: 8,
                fontSize: 12,
                fontWeight: "700",
                color: checkInResult.status === "CHECKED_IN" ? "#15803D" : "#B91C1C",
              }}
            >
              {checkInResult.message}
            </Text>
          )}
        </View>
      )}

      {/* Single Event Link: Private vs Public Toggle */}
      {activeEvent && (
        <View style={styles.modeCard}>
          <Text style={styles.modeHeading}>Single Event Link (Phone Lookup)</Text>
          <View style={styles.modeRow}>
            <TouchableOpacity
              style={[
                styles.modeBtn,
                accessMode === "private" && { backgroundColor: "#4C1D95" },
              ]}
              onPress={() => setEventAccessMode(activeEvent.id, "private")}
            >
              <Lock size={13} color={accessMode === "private" ? "#FFF" : "#645E78"} />
              <Text
                style={[
                  styles.modeBtnText,
                  accessMode === "private" && { color: "#FFF" },
                ]}
              >
                Private
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.modeBtn,
                accessMode === "public" && { backgroundColor: "#15803D" },
              ]}
              onPress={() => setEventAccessMode(activeEvent.id, "public")}
            >
              <Globe size={13} color={accessMode === "public" ? "#FFF" : "#645E78"} />
              <Text
                style={[
                  styles.modeBtnText,
                  accessMode === "public" && { color: "#FFF" },
                ]}
              >
                Public
              </Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.modeHint}>
            {accessMode === "private"
              ? "Only phone numbers on your guest list can open this link."
              : "Anyone with this link can enter their name & number to join."}
          </Text>
          <View style={styles.singleActions}>
            <TouchableOpacity
              style={[styles.waBtn, { flex: 1, justifyContent: "center" }]}
              onPress={handleShareSingleLink}
            >
              <MessageCircle size={14} color="#FFF" />
              <Text style={styles.waText}>Share Single Link</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.openBtn}
              onPress={() => Linking.openURL(singleLinkUrl)}
            >
              <ExternalLink size={15} color="#4C1D95" />
            </TouchableOpacity>
          </View>
        </View>
      )}

      <View style={styles.addCard}>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="Guest name (e.g. Vikram)"
          style={styles.input}
        />
        <TextInput
          value={phone}
          onChangeText={setPhone}
          placeholder="Mobile number (+91...)"
          keyboardType="phone-pad"
          style={styles.input}
        />
        <TouchableOpacity style={styles.addBtn} onPress={handleAdd}>
          <UserPlus size={16} color="#FFFFFF" />
          <Text style={styles.addBtnText}>Add Guest & Create Live Link</Text>
        </TouchableOpacity>
      </View>

      {eventGuests.map((guest) => (
        <View key={guest.id} style={styles.guestRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.guestName}>
              {guest.name}{" "}
              <Text style={styles.tierText}>[{(guest.group || "general").toUpperCase()}]</Text>
            </Text>
            <Text style={styles.guestMeta}>
              RSVP: {(guest.rsvp?.status || "pending").toUpperCase()} ·{" "}
              {guest.checkedIn ? "ARRIVED ✓" : `${guest.viewCount || 0} views`}
            </Text>
            <Text style={styles.tokenText}>/i/{guest.token.slice(0, 12)}...</Text>
          </View>
          <View style={{ flexDirection: "row", gap: 6 }}>
            <TouchableOpacity
              style={styles.openBtn}
              onPress={() => handleOpenAnimatedInvite(guest)}
            >
              <ExternalLink size={15} color="#4C1D95" />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.waBtn}
              onPress={() => handleShareWhatsApp(guest)}
            >
              <MessageCircle size={15} color="#FFFFFF" />
              <Text style={styles.waText}>WhatsApp</Text>
            </TouchableOpacity>
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#FAF8F5" },
  kicker: { fontSize: 11, fontWeight: "700", letterSpacing: 1.5, color: "#A6823F" },
  title: { fontFamily: "serif", fontSize: 28, fontWeight: "700", color: "#1E1B2E", marginTop: 4 },
  gateCard: {
    marginTop: 14,
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 15,
    borderWidth: 1,
    borderColor: "#4C1D95",
  },
  verifyBtn: {
    backgroundColor: "#4C1D95",
    paddingHorizontal: 14,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  modeCard: {
    marginTop: 14,
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 15,
    borderWidth: 1,
    borderColor: "#C6A15B",
  },
  modeHeading: { fontWeight: "700", fontSize: 13, color: "#1E1B2E" },
  modeRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 10,
    backgroundColor: "#FAF8F5",
    padding: 4,
    borderRadius: 12,
  },
  modeBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 9,
    borderRadius: 9,
  },
  modeBtnText: { fontSize: 12, fontWeight: "700", color: "#645E78" },
  modeHint: { fontSize: 11, color: "#645E78", marginTop: 8 },
  singleActions: { flexDirection: "row", gap: 8, marginTop: 10 },
  addCard: {
    marginTop: 14,
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E6DFD3",
    marginBottom: 16,
  },
  input: {
    backgroundColor: "#FAF8F5",
    borderWidth: 1,
    borderColor: "#E6DFD3",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 10,
    fontSize: 14,
  },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#4C1D95",
    paddingVertical: 12,
    borderRadius: 12,
  },
  addBtnText: { color: "#FFFFFF", fontWeight: "700", fontSize: 13 },
  guestRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#E6DFD3",
  },
  guestName: { fontWeight: "700", fontSize: 15, color: "#1E1B2E" },
  tierText: { fontSize: 10, color: "#A6823F", fontWeight: "700" },
  guestMeta: { fontSize: 11, color: "#645E78", marginTop: 2 },
  tokenText: { fontSize: 11, color: "#4C1D95", marginTop: 3 },
  openBtn: {
    backgroundColor: "#F7EFE0",
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  waBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "#15803D",
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
  },
  waText: { color: "#FFFFFF", fontWeight: "700", fontSize: 12 },
});
