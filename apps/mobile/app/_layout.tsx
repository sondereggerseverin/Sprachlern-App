import { Link, Stack } from "expo-router";
import { Text } from "react-native";
import type { SQLiteDatabase } from "expo-sqlite";
import { loadSettings } from "../src/db/repo";
import { configureSpeech } from "../src/lib/speech";
import { SQLiteProvider } from "expo-sqlite";
import { StatusBar } from "expo-status-bar";
import { migrateDb } from "../src/db/migrate";
import { ProfileProvider } from "../src/lib/profile";
import { colors } from "../src/lib/theme";

async function init(db: SQLiteDatabase): Promise<void> {
  await migrateDb(db);
  configureSpeech(await loadSettings(db));
}

export default function RootLayout() {
  return (
    <SQLiteProvider databaseName="sprachlern.db" onInit={init}>
      <ProfileProvider>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: colors.bg },
            headerShadowVisible: false,
            contentStyle: { backgroundColor: colors.bg },
            headerBackTitle: "Zurück",
          }}
        >
          <Stack.Screen
            name="index"
            options={{
              title: "Heute",
              headerRight: () => (
                <Link href="/settings" accessibilityLabel="Einstellungen">
                  <Text style={{ color: colors.accent, fontSize: 16 }}>Einstellungen</Text>
                </Link>
              ),
            }}
          />
          <Stack.Screen name="settings" options={{ title: "Einstellungen" }} />
          <Stack.Screen name="onboarding" options={{ headerShown: false }} />
          <Stack.Screen name="trainer" options={{ title: "Trainer" }} />
          <Stack.Screen name="reader" options={{ title: "Lesen & Hören" }} />
          <Stack.Screen name="studio/index" options={{ title: "Gesprächs-Studio" }} />
          <Stack.Screen name="studio/[scenario]" options={{ title: "Gespräch" }} />
          <Stack.Screen name="studio/guided" options={{ title: "Dialog" }} />
          <Stack.Screen name="fluency/index" options={{ title: "Flüssigkeit" }} />
          <Stack.Screen name="fluency/four-three-two" options={{ title: "4-3-2" }} />
          <Stack.Screen name="fluency/shadowing" options={{ title: "Shadowing" }} />
          <Stack.Screen name="fluency/minimal-pairs" options={{ title: "Hörtraining" }} />
        </Stack>
      </ProfileProvider>
    </SQLiteProvider>
  );
}
