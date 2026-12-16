/**
 * Minimal pairs for perception training (high-variability: played with every installed
 * voice). Only contrasts that carry meaning in the variant: r/ɾ everywhere, θ/s only
 * in Castilian Spanish (seseo elsewhere makes casa and caza sound the same).
 */
export interface MinimalPair {
  contrast: "r-ɾ" | "θ-s";
  /** [word, German gloss] for each side; side a has the first phoneme of the contrast. */
  a: [string, string];
  b: [string, string];
  variants: string[];
}

const rr = (a: [string, string], b: [string, string]): MinimalPair => ({ contrast: "r-ɾ", a, b, variants: [] });
const th = (a: [string, string], b: [string, string]): MinimalPair => ({ contrast: "θ-s", a, b, variants: ["es-ES"] });

export const minimalPairs: MinimalPair[] = [
  rr(["perro", "Hund"], ["pero", "aber"]),
  rr(["carro", "Karren / Auto"], ["caro", "teuer"]),
  rr(["cerro", "Hügel"], ["cero", "null"]),
  rr(["corro", "ich renne"], ["coro", "Chor"]),
  rr(["parra", "Weinrebe"], ["para", "für"]),
  rr(["perra", "Hündin"], ["pera", "Birne"]),
  rr(["ahorra", "spart"], ["ahora", "jetzt"]),
  rr(["enterrar", "begraben"], ["enterar", "erfahren"]),
  rr(["forro", "Futter (Stoff)"], ["foro", "Forum"]),
  rr(["mirra", "Myrrhe"], ["mira", "schau"]),
  th(["caza", "Jagd"], ["casa", "Haus"]),
  th(["cocer", "kochen"], ["coser", "nähen"]),
  th(["cima", "Gipfel"], ["sima", "Abgrund"]),
  th(["ciento", "hundert"], ["siento", "ich fühle"]),
  th(["maza", "Keule"], ["masa", "Teig"]),
  th(["loza", "Steingut"], ["losa", "Steinplatte"]),
  th(["cazo", "Kochtopf"], ["caso", "Fall"]),
  th(["abrazar", "umarmen"], ["abrasar", "verbrennen"]),
];

export const CONTRAST_LABEL: Record<MinimalPair["contrast"], { title: string; a: string; b: string }> = {
  "r-ɾ": { title: "rr oder r", a: "gerolltes rr (perro)", b: "kurzes r (pero)" },
  "θ-s": { title: "z/c oder s", a: "gelispeltes z/c (caza)", b: "s (casa)" },
};
