import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from "react-native";
import { Audio } from "expo-av";
import * as Speech from "expo-speech";
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from "react-native-reanimated";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import uuid from "react-native-uuid";
import { useAppStore } from "../store/useAppStore";
import type { VoiceManagerEnvelope } from "../types/voiceManager";
import axios from "axios";
import { api, getApiBaseUrl } from "../services/api";
import { applyVoiceManagerEnvelope, applyVoiceManagerUiHint, orderToVoiceManagerCart } from "../utils/applyVoiceManagerResponse";
import { catalogToMenuId } from "../constants/voiceCatalogMap";
import { HostEmblem } from "../components/HostEmblem";
import { pixelShadow, pixelShadowLg, pixelShadowSm, theme } from "../constants/theme";

type VoiceState = "ready" | "listening" | "processing" | "speaking";

const BAR_COUNT = 9;
const BASE_HEIGHTS = [10, 26, 34, 16, 32, 12, 28, 22, 8];
const PEAK_HEIGHTS = [20, 36, 42, 30, 40, 24, 38, 32, 18];

/** Web FormData needs a Blob; native uses { uri } (see Expo / RN upload). */
async function buildTranscribeFormData(uri: string): Promise<FormData> {
  const form = new FormData();
  if (Platform.OS === "web") {
    const res = await fetch(uri);
    const blob = await res.blob();
    const mime = blob.type || "audio/webm";
    const ext = mime.includes("webm") ? "webm" : mime.includes("ogg") ? "ogg" : "m4a";
    form.append("audio", blob, `recording.${ext}`);
    return form;
  }
  form.append("audio", { uri, type: "audio/m4a", name: "recording.m4a" } as never);
  return form;
}

function formatVoicePipelineError(e: unknown): string {
  if (axios.isAxiosError(e)) {
    const base = getApiBaseUrl();
    const code = e.code;
    const status = e.response?.status;
    const data = e.response?.data as { detail?: string; error?: string } | undefined;
    const detail = data?.detail || data?.error || e.message;
    if (code === "ECONNREFUSED" || code === "ERR_NETWORK" || /network/i.test(String(e.message))) {
      return `Cannot reach the API (${base}). Start the backend on port 3001, or set EXPO_PUBLIC_API_URL if the app runs on another device.`;
    }
    if (status === 503) {
      const d = e.response?.data as { detail?: string; error?: string; reply?: string } | undefined;
      return String(d?.detail || d?.reply || d?.error || "Voice is not configured on the server.");
    }
    if (status === 429) {
      return String(detail || "Voice service rate limit — try again in a few minutes or use the Menu tab.");
    }
    return `Voice request failed (${detail}).`;
  }
  return "Something went wrong with voice. Please try again.";
}

function WaveformBar({ index, isActive }: { index: number; isActive: boolean }) {
  const height = useSharedValue(BASE_HEIGHTS[index]);
  useEffect(() => {
    if (isActive) {
      height.value = withDelay(
        index * 90,
        withRepeat(
          withSequence(
            withTiming(PEAK_HEIGHTS[index], { duration: 260 }),
            withTiming(BASE_HEIGHTS[index], { duration: 260 })
          ),
          -1,
          true
        )
      );
    } else {
      height.value = withTiming(BASE_HEIGHTS[index], { duration: 200 });
    }
  }, [isActive, index, height]);
  const animStyle = useAnimatedStyle(() => ({ height: height.value }));
  return (
    <Animated.View
      style={[
        { width: 3, borderRadius: 2, backgroundColor: theme.accentAmber, opacity: 0.9, alignSelf: "flex-end" },
        animStyle
      ]}
    />
  );
}

type SuggestionChip = { menuId: string; label: string; emoji: string };

export function VoiceScreen() {
  const navigation = useNavigation<any>();
  const order = useAppStore((s) => s.order);
  const menuItems = useAppStore((s) => s.menuItems);
  const customerProfile = useAppStore((s) => s.customerProfile);
  const addItem = useAppStore((s) => s.addItem);
  const updateItem = useAppStore((s) => s.updateItem);
  const removeItem = useAppStore((s) => s.removeItem);
  const createOrderItemFromMenu = useAppStore((s) => s.createOrderItemFromMenu);
  const sessionIdRef = useRef<string>(String(uuid.v4()));
  const recordingRef = useRef<Audio.Recording | null>(null);
  const pendingUiHintRef = useRef<VoiceManagerEnvelope["ui_hint"] | null>(null);
  const deferUiHintRef = useRef(false);

  const [voiceState, setVoiceState] = useState<VoiceState>("ready");
  const [transcript, setTranscript] = useState("");
  const [reply, setReply] = useState("");
  const [suggestionChips, setSuggestionChips] = useState<SuggestionChip[]>([]);
  const [recording, setRecording] = useState<Audio.Recording | null>(null);
  const [showPermissionModal, setShowPermissionModal] = useState(false);
  const [permissionDenied, setPermissionDenied] = useState(false);

  useEffect(() => {
    recordingRef.current = recording;
  }, [recording]);

  useFocusEffect(
    useCallback(() => {
      return () => {
        Speech.stop();
        pendingUiHintRef.current = null;
        deferUiHintRef.current = false;
        setVoiceState("ready");
        const r = recordingRef.current;
        if (r) {
          r.stopAndUnloadAsync().catch(() => {});
          recordingRef.current = null;
        }
        setRecording(null);
      };
    }, [])
  );

  const ring1Scale = useSharedValue(1);
  const ring2Scale = useSharedValue(1);
  const ring1Opacity = useSharedValue(0.3);
  const ring2Opacity = useSharedValue(0.15);
  const isListening = voiceState === "listening";

  useEffect(() => {
    ring1Scale.value = withRepeat(
      withSequence(withTiming(1.1, { duration: 900 }), withTiming(1.0, { duration: 900 })),
      -1,
      false
    );
    ring2Scale.value = withRepeat(
      withSequence(withTiming(1.08, { duration: 1200 }), withTiming(1.0, { duration: 1200 })),
      -1,
      false
    );
    ring1Opacity.value = withRepeat(
      withSequence(withTiming(0.5, { duration: 900 }), withTiming(0.2, { duration: 900 })),
      -1,
      false
    );
    ring2Opacity.value = withRepeat(
      withSequence(withTiming(0.25, { duration: 1200 }), withTiming(0.08, { duration: 1200 })),
      -1,
      false
    );
  }, [ring1Opacity, ring1Scale, ring2Opacity, ring2Scale]);

  const ring1Style = useAnimatedStyle(() => ({
    transform: [{ scale: ring1Scale.value }],
    opacity: ring1Opacity.value
  }));
  const ring2Style = useAnimatedStyle(() => ({
    transform: [{ scale: ring2Scale.value }],
    opacity: ring2Opacity.value
  }));

  const requestMic = async () => {
    try {
      const result = await Audio.requestPermissionsAsync();
      if (!result.granted) {
        setPermissionDenied(true);
        setShowPermissionModal(true);
        return false;
      }
      setPermissionDenied(false);
      return true;
    } catch {
      return false;
    }
  };

  const startRecording = async () => {
    try {
      setSuggestionChips([]);
      pendingUiHintRef.current = null;
      deferUiHintRef.current = false;
      const granted = await requestMic();
      if (!granted) return;

      if (Platform.OS === "web" && typeof window !== "undefined") {
        if (!window.isSecureContext) {
          setReply(
            "Microphone only works on a secure page. Use http://localhost:8081 (or your Expo URL with localhost), or serve the app over HTTPS. Opening via plain http://192.168… can block the mic in Chrome."
          );
          setVoiceState("ready");
          return;
        }
        try {
          const stream = await navigator.mediaDevices?.getUserMedia?.({ audio: true });
          stream?.getTracks?.().forEach((t) => t.stop());
        } catch (webErr) {
          const name = webErr instanceof DOMException ? webErr.name : "";
          if (name === "NotAllowedError" || name === "PermissionDeniedError") {
            setReply(
              "Microphone was blocked. In Chrome: click the lock icon next to the URL → Site settings → Microphone → Allow, then reload and hold HOLD again."
            );
          } else {
            setReply(
              `Could not access the microphone (${name || String(webErr)}). Check browser permissions and that no other tab is using the mic.`
            );
          }
          setVoiceState("ready");
          return;
        }
      }

      if (Platform.OS !== "web") {
        await Audio.setAudioModeAsync({ allowsRecordingIOS: true, playsInSilentModeIOS: true });
      }

      const preset =
        Platform.OS === "web" ? Audio.RecordingOptionsPresets.LOW_QUALITY : Audio.RecordingOptionsPresets.HIGH_QUALITY;
      const { recording: activeRecording } = await Audio.Recording.createAsync(preset);
      setRecording(activeRecording);
      setVoiceState("listening");
    } catch (e) {
      console.warn("Voice startRecording", e);
      const extra =
        Platform.OS === "web" && e instanceof Error && e.message ? `\n\n(${e.message})` : "";
      setReply(
        `Could not start the microphone.${extra}\n\nOn the web: allow mic in the site settings (lock icon). On a phone: enable microphone permission for the app.`
      );
      setVoiceState("ready");
    }
  };

  const stopRecording = async () => {
    if (!recording) return;
    try {
      setVoiceState("processing");
      await recording.stopAndUnloadAsync();
      const uri = recording.getURI();
      setRecording(null);
      if (!uri) {
        setVoiceState("ready");
        return;
      }

      const form = await buildTranscribeFormData(uri);
      const transcriptResponse = await api.post<{ transcript: string }>("/voice/transcribe", form);
      setTranscript(transcriptResponse.data.transcript ?? "");

      const processResponse = await api.post<VoiceManagerEnvelope>("/voice/manager/process", {
        transcript: transcriptResponse.data.transcript,
        customer_name: customerProfile?.name ?? null,
        table_number: String(order.tableNumber),
        session_id: sessionIdRef.current,
        current_cart: orderToVoiceManagerCart(order)
      });
      const env = processResponse.data;
      setReply(env.response_text);

      const sugg = env.metadata?.menu_suggestions;
      if (Array.isArray(sugg) && sugg.length > 0) {
        const chips: SuggestionChip[] = [];
        for (const cat of sugg) {
          const mid = catalogToMenuId(String(cat));
          if (!mid) continue;
          const item = menuItems.find((m) => m.id === mid);
          if (item) chips.push({ menuId: mid, label: item.name, emoji: item.emoji });
        }
        setSuggestionChips(chips);
      } else {
        setSuggestionChips([]);
      }

      const deferUiHint =
        env.intent === "clarify" || env.intent === "menu_question" || env.intent === "off_menu";
      deferUiHintRef.current = deferUiHint;
      pendingUiHintRef.current = deferUiHint ? env.ui_hint : null;

      await applyVoiceManagerEnvelope(env, {
        navigation,
        menuItems,
        getOrder: () => useAppStore.getState().order,
        createOrderItemFromMenu,
        addItem,
        updateItem,
        removeItem
      }, { skipUiHint: deferUiHint });

      setVoiceState("speaking");
      Speech.stop();
      const finishSpeaking = () => {
        if (deferUiHintRef.current && pendingUiHintRef.current) {
          applyVoiceManagerUiHint(pendingUiHintRef.current, navigation);
        }
        pendingUiHintRef.current = null;
        deferUiHintRef.current = false;
        setVoiceState("ready");
      };

      Speech.speak(env.response_text, {
        language: "en-US",
        pitch: 1,
        rate: 0.95,
        onDone: finishSpeaking,
        onStopped: finishSpeaking,
        onError: finishSpeaking
      });
    } catch (e) {
      console.error(e);
      setSuggestionChips([]);
      pendingUiHintRef.current = null;
      deferUiHintRef.current = false;
      let hint = formatVoicePipelineError(e);
      if (typeof __DEV__ !== "undefined" && __DEV__ && axios.isAxiosError(e)) {
        hint = `${hint}\n(${e.message})`;
      }
      setReply(hint);
      setVoiceState("ready");
    }
  };

  const statusLabel =
    voiceState === "listening"
      ? "LISTENING"
      : voiceState === "processing"
        ? "THINKING"
        : voiceState === "speaking"
          ? "SPEAKING"
          : "READY";

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.root}>
        <View style={styles.topBar}>
          <Text style={styles.topBarTitle}>VOICE ORDER</Text>
          <View style={styles.statusBadge}>
            {voiceState === "processing" ? (
              <ActivityIndicator size="small" color={theme.accentAmber} />
            ) : (
              <View style={[styles.statusDot, { backgroundColor: isListening ? theme.accentRed : theme.accentGreen }]} />
            )}
            <Text style={styles.statusBadgeText}>{statusLabel}</Text>
          </View>
        </View>

        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.orbCard}>
            <View style={styles.orbWrap}>
              <Animated.View style={[styles.ring2, ring2Style]} />
              <Animated.View style={[styles.ring1, ring1Style]} />
              <View style={styles.orb}>
                <HostEmblem variant="orb" />
              </View>
            </View>

            <View style={styles.waveRow}>
              {Array(BAR_COUNT)
                .fill(0)
                .map((_, i) => (
                  <WaveformBar key={i} index={i} isActive={isListening} />
                ))}
            </View>
          </View>

          <View style={styles.youSaid}>
            <Text style={styles.panelLabel}>YOU SAID</Text>
            <Text style={[styles.panelBody, !transcript && styles.placeholder]}>
              {transcript || "Hold the button and speak your order..."}
            </Text>
          </View>

          <View style={styles.assistant}>
            <Text style={styles.assistantLabel}>ASSISTANT</Text>
            <Text style={styles.assistantBody}>
              {permissionDenied
                ? "Microphone access was denied. You can still order from the menu."
                : reply ||
                  'Tell me what you\'d like. Try: "Add a club sandwich with sourdough."'}
            </Text>
            {suggestionChips.length > 0 && (
              <View style={styles.suggestionBlock}>
                <Text style={styles.suggestionLabel}>TAP TO CUSTOMIZE</Text>
                <View style={styles.suggestionRow}>
                  {suggestionChips.map((c) => (
                    <Pressable
                      key={c.menuId}
                      style={styles.suggestionChip}
                      onPress={() => navigation.navigate("Customize", { itemId: c.menuId })}
                    >
                      <Text style={styles.suggestionEmoji}>{c.emoji}</Text>
                      <Text style={styles.suggestionChipText} numberOfLines={2}>
                        {c.label}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            )}
          </View>
        </ScrollView>

        <View style={styles.controls}>
          <Pressable style={styles.ghostBtn}>
            <Text style={styles.ghostText}>END</Text>
          </Pressable>
          <Pressable
            disabled={permissionDenied}
            onPressIn={startRecording}
            onPressOut={stopRecording}
            style={({ pressed }) => [
              styles.holdBtn,
              permissionDenied && { opacity: 0.5 },
              pressed && styles.holdBtnPressed
            ]}
          >
            <Text style={styles.holdText}>HOLD</Text>
          </Pressable>
          <Pressable style={styles.ghostBtn} onPress={() => navigation.navigate("Root", { screen: "Order" })}>
            <Text style={styles.ghostText}>ORDER</Text>
          </Pressable>
        </View>
      </View>

      <Modal visible={showPermissionModal} transparent animationType="fade">
        <View style={styles.modalBg}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Microphone Required</Text>
            <Text style={styles.modalText}>Voice ordering needs mic access. You can still use the menu.</Text>
            <TouchableOpacity style={styles.modalCta} onPress={() => setShowPermissionModal(false)}>
              <Text style={styles.modalCtaText}>GOT IT</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.bgBase },
  root: { flex: 1 },
  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: theme.bgPanel,
    borderBottomWidth: theme.borderWidth,
    borderBottomColor: theme.borderColor
  },
  topBarTitle: { fontFamily: theme.fontDisplay, fontSize: 8, color: theme.textPrimary },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: theme.bgCard,
    borderWidth: 2,
    borderColor: theme.borderColor,
    borderRadius: theme.radiusCard,
    paddingHorizontal: 10,
    paddingVertical: 4
  },
  statusDot: { width: 8, height: 8, borderRadius: 2 },
  statusBadgeText: { fontFamily: theme.fontDisplay, fontSize: 7, color: theme.textPrimary },
  scroll: { paddingBottom: 24, alignItems: "center" },
  orbCard: {
    margin: 20,
    backgroundColor: theme.bgCard,
    borderRadius: theme.radiusCard,
    borderWidth: theme.borderWidth,
    borderColor: theme.borderColor,
    padding: 24,
    alignItems: "center",
    width: "92%",
    maxWidth: 400,
    ...pixelShadowLg
  },
  orbWrap: {
    width: 200,
    height: 200,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16
  },
  ring2: {
    position: "absolute",
    left: "50%",
    top: "50%",
    width: 176,
    height: 176,
    marginLeft: -88,
    marginTop: -88,
    borderRadius: 88,
    borderWidth: 1,
    borderColor: theme.accentAmber
  },
  ring1: {
    position: "absolute",
    left: "50%",
    top: "50%",
    width: 148,
    height: 148,
    marginLeft: -74,
    marginTop: -74,
    borderRadius: 74,
    borderWidth: 1,
    borderColor: theme.accentAmber
  },
  orb: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: theme.bgPanel,
    borderWidth: theme.borderWidthHeavy,
    borderColor: theme.borderColor,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    ...pixelShadowLg
  },
  waveRow: {
    flexDirection: "row",
    gap: 5,
    alignItems: "flex-end",
    height: 48,
    alignSelf: "center"
  },
  youSaid: {
    width: "92%",
    maxWidth: 400,
    backgroundColor: theme.bgCard,
    borderRadius: theme.radiusCard,
    borderWidth: theme.borderWidth,
    borderColor: theme.borderColor,
    padding: 14,
    marginBottom: 12,
    ...pixelShadow
  },
  panelLabel: { fontFamily: theme.fontDisplay, fontSize: 7, color: theme.textSecondary, marginBottom: 8 },
  panelBody: { fontFamily: theme.fontBody, fontSize: 13, color: theme.textPrimary },
  placeholder: { color: theme.textMuted, fontStyle: "italic" },
  assistant: {
    width: "92%",
    maxWidth: 400,
    backgroundColor: "#FFF0D0",
    borderRadius: theme.radiusCard,
    borderWidth: theme.borderWidth,
    borderColor: theme.borderColor,
    padding: 14,
    ...pixelShadow
  },
  assistantLabel: { fontFamily: theme.fontDisplay, fontSize: 7, color: theme.accentAmber, marginBottom: 8 },
  assistantBody: { fontFamily: theme.fontBody, fontSize: 13, color: theme.textPrimary, lineHeight: 20 },
  suggestionBlock: { marginTop: 14, width: "100%" },
  suggestionLabel: {
    fontFamily: theme.fontDisplay,
    fontSize: 6,
    color: theme.textSecondary,
    marginBottom: 8
  },
  suggestionRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  suggestionChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    maxWidth: "48%",
    flexGrow: 1,
    minWidth: "44%",
    backgroundColor: theme.bgCard,
    borderRadius: theme.radiusButton,
    borderWidth: 2,
    borderColor: theme.borderColor,
    paddingVertical: 10,
    paddingHorizontal: 10,
    ...pixelShadowSm
  },
  suggestionEmoji: { fontSize: 22, lineHeight: 26 },
  suggestionChipText: {
    flex: 1,
    minWidth: 0,
    fontFamily: theme.fontDisplay,
    fontSize: 6,
    color: theme.textPrimary,
    lineHeight: 12
  },
  controls: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: theme.borderWidth,
    borderTopColor: theme.borderColor,
    backgroundColor: theme.bgPanel
  },
  ghostBtn: {
    borderRadius: theme.radiusButton,
    borderWidth: theme.borderWidth,
    borderColor: theme.borderColor,
    backgroundColor: theme.bgCard,
    paddingHorizontal: 16,
    paddingVertical: 10,
    ...pixelShadowSm
  },
  ghostText: { fontFamily: theme.fontDisplay, fontSize: 8, color: theme.textPrimary },
  holdBtn: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: theme.accentAmber,
    borderWidth: theme.borderWidthHeavy,
    borderColor: theme.borderColor,
    alignItems: "center",
    justifyContent: "center",
    ...pixelShadowLg
  },
  holdBtnPressed: {
    transform: [{ translateX: 2 }, { translateY: 2 }],
    shadowColor: theme.shadowColor,
    shadowOffset: { width: 6, height: 6 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 6
  },
  holdText: { color: theme.textOnAccent, fontFamily: theme.fontDisplay, fontSize: 9 },
  modalBg: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.55)",
    alignItems: "center",
    justifyContent: "center",
    padding: 24
  },
  modalCard: {
    backgroundColor: theme.bgCard,
    borderRadius: theme.radiusCard,
    padding: 24,
    borderWidth: theme.borderWidth,
    borderColor: theme.borderColor,
    width: "100%",
    ...pixelShadowLg
  },
  modalTitle: { fontFamily: theme.fontDisplay, fontSize: 10, color: theme.textPrimary, marginBottom: 10 },
  modalText: { fontFamily: theme.fontBody, fontSize: 13, color: theme.textSecondary, marginBottom: 20 },
  modalCta: {
    backgroundColor: theme.accentAmber,
    borderRadius: theme.radiusButton,
    borderWidth: theme.borderWidth,
    borderColor: theme.borderColor,
    padding: 12,
    alignItems: "center"
  },
  modalCtaText: { fontFamily: theme.fontDisplay, fontSize: 9, color: theme.textOnAccent }
});