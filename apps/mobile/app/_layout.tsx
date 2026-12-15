import { Stack } from "expo-router";
import { SQLiteProvider } from "expo-sqlite";
import { StatusBar } from "expo-status-bar";
import { migrateDb } from "../src/db/migrate";
import { colors } from "../src/lib/theme";

export default function RootLayout() {
  return (
    <SQLiteProvider databaseName="sprachlern.db" onInit={migrateDb}>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.bg },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.bg },
        }}
      >
        <Stack.Screen name="index" options={{ title: "Heute" }} />
        <Stack.Screen name="trainer" options={{ title: "Trainer" }} />
        <Stack.Screen name="reader" options={{ title: "Lesen & Hören" }} />
      </Stack>
    </SQLiteProvider>
  );
}
