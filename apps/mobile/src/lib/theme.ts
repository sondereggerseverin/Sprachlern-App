export const colors = {
  bg: "#F7F6F2",
  card: "#FFFFFF",
  text: "#1C1B1A",
  muted: "#6B6862",
  border: "#E2DFD8",
  accent: "#2F6FDB",
  good: "#2E8B57",
  warn: "#C98A1B",
  bad: "#C2453A",
  strand: {
    input: "#2F6FDB",
    output: "#8A4FD8",
    language_focus: "#2E8B57",
    fluency: "#D9822B",
  },
} as const;

export const STRAND_LABEL = {
  input: "Input",
  output: "Output",
  language_focus: "Sprachfokus",
  fluency: "Flüssigkeit",
} as const;

export const SPEECH_LANGUAGE = "es-ES";
