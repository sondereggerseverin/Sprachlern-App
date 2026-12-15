export interface FluencyTopic {
  key: string;
  titleDe: string;
  /** Prompt shown in Spanish, so the learner stays in the language. */
  prompt: string;
  /** Seed chunk keys the topic relies on. The topic unlocks once all of them were recalled at least once. */
  chunkKeys: string[];
}

export const fluencyTopics: FluencyTopic[] = [
  {
    key: "mi-dia",
    titleDe: "Mein Tag",
    prompt: "Cuenta qué haces normalmente por la mañana y qué tienes que hacer hoy.",
    chunkKeys: ["por-la-manana", "tener-que", "acabar-de"],
  },
  {
    key: "de-donde-soy",
    titleDe: "Woher ich komme",
    prompt: "Di de dónde eres, dónde vives ahora y cómo estás hoy.",
    chunkKeys: ["soy-de", "estoy-estado"],
  },
  {
    key: "buscar-piso",
    titleDe: "Wohnungssuche",
    prompt: "Describe el piso de tus sueños: dónde está, cuánto cuesta y qué te gustaría tener.",
    chunkKeys: ["el-piso", "cuanto-cuesta", "me-gustaria", "donde-esta"],
  },
  {
    key: "en-el-bar",
    titleDe: "Im Café",
    prompt: "Pide algo en un bar, comenta el tiempo que hace y pide la cuenta.",
    chunkKeys: ["para-mi", "hace-calor", "la-cuenta"],
  },
];
