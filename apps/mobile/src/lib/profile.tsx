import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { useSQLiteContext } from "expo-sqlite";
import { loadProfile, saveProfile, type LearnerProfile } from "../db/repo";

interface ProfileState {
  profile: LearnerProfile | null;
  loaded: boolean;
  update: (p: LearnerProfile) => Promise<void>;
}

const ProfileContext = createContext<ProfileState | null>(null);

export function ProfileProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const [profile, setProfile] = useState<LearnerProfile | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    void loadProfile(db).then((p) => {
      setProfile(p);
      setLoaded(true);
    });
  }, [db]);

  const update = useCallback(
    async (p: LearnerProfile) => {
      await saveProfile(db, p);
      setProfile(p);
    },
    [db],
  );

  return <ProfileContext.Provider value={{ profile, loaded, update }}>{children}</ProfileContext.Provider>;
}

export function useProfile(): ProfileState {
  const ctx = useContext(ProfileContext);
  if (!ctx) throw new Error("useProfile must be used inside ProfileProvider");
  return ctx;
}

/** TTS voice locale for the learner's variant. Latin American Spanish uses a Mexican voice. */
export function speechLanguage(variant: string | undefined): string {
  return variant === "es-419" ? "es-MX" : "es-ES";
}
