import type { PlacementBand } from "@sprachlern/core";

export interface PlacementItem {
  word: string;
  /** null = pseudo-word (looks Spanish, does not exist). */
  band: PlacementBand | null;
}

export interface ListeningItem {
  cefr: "A1" | "A2" | "B1" | "B2";
  sentence: string;
  options: string[];
  /** Index into options. */
  correct: number;
}

const B1: PlacementBand = { from: 1, to: 500 };
const B2: PlacementBand = { from: 501, to: 1000 };
const B3: PlacementBand = { from: 1001, to: 2000 };
const B4: PlacementBand = { from: 2001, to: 3000 };
const B5: PlacementBand = { from: 3001, to: 5000 };

/**
 * Yes/No items per frequency band. Ranks are hand-assigned approximations until the
 * content pipeline imports a frequency list; the bands, not exact ranks, drive scoring.
 */
export const placementItems: PlacementItem[] = [
  ...["la casa", "el tiempo", "hablar", "también", "siempre", "la mujer", "poder", "nuevo"].map((word) => ({ word, band: B1 })),
  ...["la ciudad", "esperar", "el dinero", "pronto", "la ventana", "fácil", "llevar", "la semana"].map((word) => ({ word, band: B2 })),
  ...["la cocina", "aprovechar", "el barrio", "sencillo", "despacio", "el regalo", "enfadado", "quejarse"].map((word) => ({ word, band: B3 })),
  ...["agotado", "averiguar", "el presupuesto", "estropearse", "madrugar", "el recado", "tropezar", "apetecer"].map((word) => ({ word, band: B4 })),
  ...["desempeñar", "el plazo", "ajeno", "vislumbrar", "amueblado", "el trámite", "acogedor", "la reclamación"].map((word) => ({ word, band: B5 })),
  ...["trubar", "el calbro", "fusente", "el pindero", "mesolio", "la brendal", "esquirar", "volpena"].map((word) => ({ word, band: null })),
];

export const listeningItems: ListeningItem[] = [
  {
    cefr: "A1",
    sentence: "Hola, me llamo Ana y vivo en Barcelona.",
    options: ["Ana wohnt in Barcelona.", "Ana fährt nach Barcelona.", "Ana kennt niemanden in Barcelona."],
    correct: 0,
  },
  {
    cefr: "A2",
    sentence: "El tren sale a las ocho, así que tenemos que darnos prisa.",
    options: ["Der Zug hat Verspätung.", "Wir müssen uns beeilen, der Zug fährt um acht.", "Wir nehmen lieber den Bus."],
    correct: 1,
  },
  {
    cefr: "B1",
    sentence: "Si hubiera sabido que estabas enfermo, te habría llamado antes.",
    options: [
      "Ich rufe dich an, wenn du krank bist.",
      "Ich wusste, dass du krank bist, und habe angerufen.",
      "Hätte ich gewusst, dass du krank bist, hätte ich früher angerufen.",
    ],
    correct: 2,
  },
  {
    cefr: "B2",
    sentence: "Por mucho que insistas, no pienso cambiar de opinión a estas alturas.",
    options: [
      "So sehr du auch drängst, ich ändere meine Meinung jetzt nicht mehr.",
      "Wenn du darauf bestehst, denke ich noch einmal darüber nach.",
      "Ich habe meine Meinung inzwischen geändert.",
    ],
    correct: 0,
  },
];
