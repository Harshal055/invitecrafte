import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Linking,
  Image,
  StyleSheet,
} from "react-native";
import {
  UserPlus,
  MessageCircle,
  ExternalLink,
  Lock,
  Globe,
  ScanLine,
  Trash2,
} from "lucide-react-native";
import { buildWhatsAppShareUrl, GUEST_GROUPS } from "../../../packages/design-engine";
import { useMobileStore } from "../../src/store/useMobileStore";
import {
  PUBLIC_WEB_ORIGIN,
  mobileApi,
  resolveMobileAssetUrl,
} from "../../src/services/api";

const RSVP_LABELS = { accepted: "Coming", maybe: "Maybe", declined: "Not coming" };

export default function GuestsScreen() {
  const {
    events,
    guests,
    selectedEventId,
    setSelectedEventId,
    syncFromServer,
    addGuest,
    markShared,
    setEventAccessMode,
    deleteEventPhoto,
  } = useMobileStore();

  useEffect(() => {
    syncFromServer();
  }, [syncFromServer]);

  const activeEvent = events.find((e) => e.id === selectedEventId) || events[0];
  const eventGuests = guests.filter((g) => g.eventId === activeEvent?.id);
  const accessMode = activeEvent?.accessMode || "private";
  const singleLinkUrl = `${PUBLIC_WEB_ORIGIN}/e/${activeEvent?.slug || activeEvent?.id || "rahul-priya"}`;

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [group, setGroup] = useState("general");
  const [passCode, setPassCode] = useState("");
  const [checkInResult, setCheckInResult] = useState(null);

  async function handleAdd() {
    if (!name.trim() || !activeEvent) return;
    await addGuest(activeEvent.id, name, phone, group);
    setName("");
    setPhone("");
  }

  async function handleGateCheckIn() {
    if (!passCode.trim() || !activeEvent) return;
    try {
      const res = await mobileApi.checkInGuest(activeEvent.id, passCode);
      setCheckInResult(res);
      setPassCode("");
      syncFromServer();
    } catch {
      setCheckInResult({
        status: "OFFLINE",
        message: "Could not reach the server. Check your connection and try again.",
      });
    }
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
      <Text style={styles.kicker}>Guests</Text>
      <Text style={styles.title}>{activeEvent?.title || "Event Guests"}</Text>

      {/* Event Switcher */}
      {events.length > 1 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8, marginTop: 12 }}
        >
          {events.map((evt) => {
            const selected = evt.id === activeEvent?.id;
            return (
              <TouchableOpacity
                key={evt.id}
                onPress={() => setSelectedEventId(evt.id)}
                style={[styles.eventChip, selected && styles.eventChipActive]}
              >
                <Text style={[styles.eventChipText, selected && { color: "#FFFFFF" }]}>
                  {evt.title}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      )}

      {/* Quick Gate Pass Verification */}
      {activeEvent && (
        <View style={styles.gateCard}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <ScanLine size={15} color="#0B5D4E" />
            <Text style={styles.modeHeading}>Check in a guest</Text>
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
          <Text style={styles.modeHeading}>One link for everyone</Text>
          <View style={styles.modeRow}>
            <TouchableOpacity
              style={[
                styles.modeBtn,
                accessMode === "private" && { backgroundColor: "#0B5D4E" },
              ]}
              onPress={() => setEventAccessMode(activeEvent.id, "private")}
            >
              <Lock size={13} color={accessMode === "private" ? "#FFF" : "#55645D"} />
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
              <Globe size={13} color={accessMode === "public" ? "#FFF" : "#55645D"} />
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
              <Text style={styles.waText}>Share link</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.openBtn}
              onPress={() => Linking.openURL(singleLinkUrl)}
            >
              <ExternalLink size={15} color="#0B5D4E" />
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Add Guest with Tier Selector */}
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
        <View style={styles.tierRow}>
          {GUEST_GROUPS.map((g) => {
            const active = group === g.id;
            return (
              <TouchableOpacity
                key={g.id}
                onPress={() => setGroup(g.id)}
                style={[styles.tierPill, active && styles.tierPillActive]}
              >
                <Text style={[styles.tierPillText, active && { color: "#FFFFFF" }]}>
                  {g.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
        <TouchableOpacity style={styles.addBtn} onPress={handleAdd}>
          <UserPlus size={16} color="#FFFFFF" />
          <Text style={styles.addBtnText}>Add guest</Text>
        </TouchableOpacity>
      </View>

      {/* Host Photo Wall Moderation */}
      {Array.isArray(activeEvent?.photos) && activeEvent.photos.length > 0 && (
        <View style={styles.photoCard}>
          <Text style={styles.modeHeading}>
            Guest photos ({activeEvent.photos.length})
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 10, marginTop: 10 }}
          >
            {activeEvent.photos.map((photo) => (
              <View key={photo.id} style={styles.photoItem}>
                <Image
                  source={{ uri: resolveMobileAssetUrl(photo.url) }}
                  style={styles.photoImg}
                />
                <Text numberOfLines={1} style={styles.photoGuest}>
                  {photo.guestName}
                </Text>
                <TouchableOpacity
                  style={styles.photoDelBtn}
                  onPress={() => deleteEventPhoto(activeEvent.id, photo.id)}
                >
                  <Trash2 size={12} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            ))}
          </ScrollView>
        </View>
      )}

      {eventGuests.map((guest) => (
        <View key={guest.id} style={styles.guestRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.guestName}>
              {guest.name}{" "}
              <Text style={styles.tierText}>{GUEST_GROUPS.find((g) => g.id === guest.group)?.label || "General"}</Text>
            </Text>
            <Text style={styles.guestMeta}>
              {RSVP_LABELS[guest.rsvp?.status] || "No reply yet"} ·{" "}
              {guest.checkedIn ? "Arrived" : `${guest.viewCount || 0} views`}
            </Text>
          </View>
          <View style={{ flexDirection: "row", gap: 6 }}>
            <TouchableOpacity
              style={styles.openBtn}
              onPress={() => handleOpenAnimatedInvite(guest)}
            >
              <ExternalLink size={15} color="#0B5D4E" />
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
  page: { flex: 1, backgroundColor: "#F6F8F6" },
  kicker: { fontSize: 12, fontWeight: "700", color: "#875000" },
  title: { fontSize: 28, fontWeight: "700", color: "#13201C", marginTop: 4 },
  eventChip: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#D9E0DB",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  eventChipActive: { backgroundColor: "#0B5D4E", borderColor: "#0B5D4E" },
  eventChipText: { fontSize: 12, fontWeight: "700", color: "#13201C" },
  gateCard: {
    marginTop: 14,
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 15,
    borderWidth: 1,
    borderColor: "#0B5D4E",
  },
  verifyBtn: {
    backgroundColor: "#0B5D4E",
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
    borderColor: "#F2A41F",
  },
  modeHeading: { fontWeight: "700", fontSize: 13, color: "#13201C" },
  modeRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 10,
    backgroundColor: "#F6F8F6",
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
  modeBtnText: { fontSize: 12, fontWeight: "700", color: "#55645D" },
  modeHint: { fontSize: 11, color: "#55645D", marginTop: 8 },
  singleActions: { flexDirection: "row", gap: 8, marginTop: 10 },
  addCard: {
    marginTop: 14,
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: "#D9E0DB",
    marginBottom: 16,
  },
  input: {
    backgroundColor: "#F6F8F6",
    borderWidth: 1,
    borderColor: "#D9E0DB",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 10,
    fontSize: 14,
  },
  tierRow: { flexDirection: "row", gap: 6, marginBottom: 12 },
  tierPill: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#D9E0DB",
    backgroundColor: "#F6F8F6",
  },
  tierPillActive: { backgroundColor: "#0B5D4E", borderColor: "#0B5D4E" },
  tierPillText: { fontSize: 10, fontWeight: "800", color: "#55645D" },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#0B5D4E",
    paddingVertical: 12,
    borderRadius: 12,
  },
  addBtnText: { color: "#FFFFFF", fontWeight: "700", fontSize: 13 },
  photoCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 15,
    borderWidth: 1,
    borderColor: "#D9E0DB",
    marginBottom: 16,
  },
  photoItem: {
    width: 96,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: "#F6F8F6",
    borderWidth: 1,
    borderColor: "#D9E0DB",
  },
  photoImg: { width: 96, height: 96 },
  photoGuest: { fontSize: 10, fontWeight: "700", color: "#13201C", padding: 5 },
  photoDelBtn: {
    position: "absolute",
    top: 5,
    right: 5,
    backgroundColor: "#BE123C",
    padding: 5,
    borderRadius: 8,
  },
  guestRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#D9E0DB",
  },
  guestName: { fontWeight: "700", fontSize: 15, color: "#13201C" },
  tierText: { fontSize: 10, color: "#875000", fontWeight: "700" },
  guestMeta: { fontSize: 11, color: "#55645D", marginTop: 2 },
  openBtn: {
    backgroundColor: "#FDF1DA",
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
