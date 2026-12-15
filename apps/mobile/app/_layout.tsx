import { Stack } from "expo-router";
import { SQLiteProvider } from "expo-sqlite";
import { StatusBar } from "expo-status-bar";
import { migrateDb } from "../src/db/migrate";
import { ProfileProvider } from "../src/lib/profile";
import { colors } from "../src/lib/theme";

export default function RootLayout() {
  return (
    <SQLiteProvider databaseName="sprachlern.db" onInit={migrateDb}>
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
          <Stack.Screen name="index" options={{ title: "Heute" }} />
          <Stack.Screen name="onboarding" options={{ headerShown: false }} />
          <Stack.Screen name="trainer" options={{ title: "Trainer" }} />
          <Stack.Screen name="reader" options={{ title: "Lesen & Hören" }} />
          <Stack.Screen name="studio/index" options={{ title: "Gesprächs-Studio" }} />
          <Stack.Screen name="studio/[scenario]" options={{ title: "Gespräch" }} />
          <Stack.Screen name="fluency/index" options={{ title: "Flüssigkeit" }} />
          <Stack.Screen name="fluency/four-three-two" options={{ title: "4-3-2" }} />
          <Stack.Screen name="fluency/shadowing" options={{ title: "Shadowing" }} />
        </Stack>
      </ProfileProvider>
    </SQLiteProvider>
  );
}
