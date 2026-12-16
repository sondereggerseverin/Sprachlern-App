import { useEffect, useState } from "react";
import { AppState, Linking, Platform } from "react-native";
import * as Speech from "expo-speech";
import { rankVoices, type VoiceChoice } from "@sprachlern/core";

/** Locales to try for each learner variant, best first. */
const VARIANT_LOCALES: Record<string, readonly string[]> = {
  "es-ES": ["es-ES"],
  "es-419": ["es-MX", "es-US", "es-419", "es-CO", "es-AR"],
};

const localesFor = (variant: string | undefined) => VARIANT_LOCALES[variant ?? "es-ES"] ?? VARIANT_LOCALES["es-ES"]!;

let generation = 0;
let voicesPromise: Promise<Speech.Voice[]> | null = null;

function loadVoices(): Promise<Speech.Voice[]> {
  if (!voicesPromise) {
    voicesPromise = Speech.getAvailableVoicesAsync()
      .then(async (voices) => {
        // Android's TTS engine may still be initialising on the first call.
        if (voices.length > 0) return voices;
        await new Promise((r) => setTimeout(r, 800));
        return Speech.getAvailableVoicesAsync();
      })
      .catch(() => [] as Speech.Voice[]);
    void voicesPromise.then((voices) => {
      if (voices.length === 0) voicesPromise = null; // retry next time
    });
  }
  return voicesPromise;
}

/** User preferences, loaded from the settings table at start-up. */
const prefs = { rateFactor: 1, voiceByVariant: {} as Record<string, string> };

export function configureSpeech(settings: Record<string, string>): void {
  const rate = Number(settings["speech.rate"]);
  prefs.rateFactor = Number.isFinite(rate) && rate > 0 ? rate : 1;
  prefs.voiceByVariant = {};
  for (const [key, value] of Object.entries(settings)) {
    if (key.startsWith("speech.voice.")) prefs.voiceByVariant[key.slice("speech.voice.".length)] = value;
  }
}

export function speechRateFactor(): number {
  return prefs.rateFactor;
}

/** Spanish voices installed on the device, best first. */
export async function listVoices(variant: string | undefined): Promise<VoiceChoice[]> {
  return rankVoices(await loadVoices(), localesFor(variant));
}

export async function chooseVoice(variant: string | undefined): Promise<VoiceChoice | null> {
  const ranked = await listVoices(variant);
  const chosen = prefs.voiceByVariant[variant ?? "es-ES"];
  return ranked.find((c) => c.voice.identifier === chosen) ?? ranked[0] ?? null;
}

/** Forget cached voices, e.g. after the user installed a new one. */
export function refreshVoices(): void {
  voicesPromise = null;
}

export interface SpeakOptions {
  rate?: number;
  /** Use this voice instead of the preferred one (high-variability training). */
  voice?: { identifier: string; language: string };
  onDone?: () => void;
  onStopped?: () => void;
  onBoundary?: (ev: unknown) => void;
}

/**
 * Speaks Spanish text with an explicitly chosen Spanish voice.
 * Without an explicit voice the engine silently falls back to the device
 * language and reads Spanish with a German (or English) voice.
 */
export function speak(text: string, variant: string | undefined, options: SpeakOptions = {}): void {
  Speech.stop();
  const ticket = ++generation;
  const cleaned = text.replace(/^[—–-]\s*/, "").replace(/_{2,}/g, " ");
  const resolve = options.voice
    ? Promise.resolve<VoiceChoice | null>({ voice: { ...options.voice, name: options.voice.identifier, quality: "" }, exactLocale: true })
    : chooseVoice(variant);
  void resolve.then((choice) => {
    if (ticket !== generation) return; // stopped or superseded meanwhile
    Speech.speak(cleaned, {
      language: choice?.voice.language ?? localesFor(variant)[0],
      ...(choice ? { voice: choice.voice.identifier } : {}),
      // Android's rate 1.0 is brisk for learners; keep relative steps but slightly slower overall.
      rate: (options.rate ?? 1) * prefs.rateFactor * (Platform.OS === "android" ? 0.92 : 1),
      ...(options.onDone ? { onDone: options.onDone } : {}),
      ...(options.onStopped ? { onStopped: options.onStopped } : {}),
      ...(options.onBoundary ? { onBoundary: options.onBoundary } : {}),
    });
  });
}

export function stopSpeaking(): void {
  generation++;
  Speech.stop();
}

export type VoiceStatus = "checking" | "ok" | "other-variant" | "missing";

/** Whether a fitting Spanish voice is installed, for showing a hint. */
export function useVoiceStatus(variant: string | undefined): VoiceStatus {
  const [status, setStatus] = useState<VoiceStatus>("checking");
  useEffect(() => {
    let active = true;
    const check = () =>
      void chooseVoice(variant).then((c) => {
        if (active) setStatus(!c ? "missing" : c.exactLocale ? "ok" : "other-variant");
      });
    check();
    // Re-check after returning from the system voice installer.
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        refreshVoices();
        check();
      }
    });
    return () => {
      active = false;
      sub.remove();
    };
  }, [variant]);
  return status;
}

/** Opens the system dialog that downloads voice data for the TTS engine. */
export async function openVoiceInstaller(): Promise<void> {
  refreshVoices();
  if (Platform.OS === "android") {
    try {
      await Linking.sendIntent("android.speech.tts.engine.INSTALL_TTS_DATA");
      return;
    } catch {
      try {
        await Linking.sendIntent("com.android.settings.TTS_SETTINGS");
        return;
      } catch {
        /* fall through */
      }
    }
  }
  await Linking.openSettings();
}
