import { useCallback, useRef } from "react";
import { AppState } from "react-native";
import { useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import type { Module } from "@sprachlern/schema";
import { MODULE_STRAND } from "@sprachlern/schema";
import { recordActivity } from "../db/repo";

/**
 * Counts seconds while the screen is focused and the app is in the foreground, and
 * books them on the module's strand when the screen loses focus.
 */
export function useActiveTime(module: Module): void {
  const db = useSQLiteContext();
  const startedAt = useRef<number | null>(null);
  const seconds = useRef(0);

  useFocusEffect(
    useCallback(() => {
      const pause = () => {
        if (startedAt.current !== null) seconds.current += (Date.now() - startedAt.current) / 1000;
        startedAt.current = null;
      };
      const resume = () => {
        if (startedAt.current === null) startedAt.current = Date.now();
      };
      resume();
      const sub = AppState.addEventListener("change", (state) => (state === "active" ? resume() : pause()));
      return () => {
        sub.remove();
        pause();
        const total = seconds.current;
        seconds.current = 0;
        void recordActivity(db, module, MODULE_STRAND[module], total);
      };
    }, [db, module]),
  );
}
