import type { SeedChunk } from "@sprachlern/schema";
import { seedChunksA1A2 } from "./chunksA1A2";

/**
 * Hand-written starter chunks (A1–A2) so the trainer works before the content pipeline
 * exists. Everyday, high-frequency language only; every chunk has three different
 * sentences for interleaving.
 */
const starterChunks: SeedChunk[] = [
  {
    key: "tener-que",
    answer: "tengo que",
    meaningDe: "ich muss",
    patternKey: null,
    variants: [],
    contexts: [
      { key: "1", sentence: "Mañana tengo que trabajar temprano.", translationDe: "Morgen muss ich früh arbeiten." },
      { key: "2", sentence: "Esta tarde tengo que llamar a mi madre.", translationDe: "Heute Nachmittag muss ich meine Mutter anrufen." },
      { key: "3", sentence: "Lo siento, tengo que irme ya.", translationDe: "Tut mir leid, ich muss jetzt gehen." },
    ],
  },
  {
    key: "me-gustaria",
    answer: "me gustaría",
    meaningDe: "ich hätte gern / ich würde gern",
    patternKey: null,
    variants: [],
    contexts: [
      { key: "1", sentence: "Me gustaría reservar una mesa para dos.", translationDe: "Ich würde gern einen Tisch für zwei reservieren." },
      { key: "2", sentence: "Me gustaría ver el piso esta semana.", translationDe: "Ich würde die Wohnung gern diese Woche besichtigen." },
      { key: "3", sentence: "Me gustaría pagar con tarjeta.", translationDe: "Ich würde gern mit Karte zahlen." },
    ],
  },
  {
    key: "donde-esta",
    answer: "dónde está",
    meaningDe: "wo ist",
    patternKey: "ser_estar",
    variants: [],
    contexts: [
      { key: "1", sentence: "Perdone, ¿dónde está la estación?", translationDe: "Entschuldigung, wo ist der Bahnhof?" },
      { key: "2", sentence: "¿Sabes dónde está mi móvil?", translationDe: "Weißt du, wo mein Handy ist?" },
      { key: "3", sentence: "¿Dónde está la farmacia más cercana?", translationDe: "Wo ist die nächste Apotheke?" },
    ],
  },
  {
    key: "estoy-estado",
    answer: "estoy",
    meaningDe: "ich bin (Zustand, Ort)",
    patternKey: "ser_estar",
    variants: [],
    contexts: [
      { key: "1", sentence: "Hoy estoy muy cansada.", translationDe: "Heute bin ich sehr müde." },
      { key: "2", sentence: "No puedo salir, estoy enfermo.", translationDe: "Ich kann nicht ausgehen, ich bin krank." },
      { key: "3", sentence: "Ya estoy en casa, ven cuando quieras.", translationDe: "Ich bin schon zu Hause, komm, wann du willst." },
    ],
  },
  {
    key: "soy-de",
    answer: "soy de",
    meaningDe: "ich komme aus (Herkunft)",
    patternKey: "ser_estar",
    variants: [],
    contexts: [
      { key: "1", sentence: "Soy de Suiza, pero vivo en Madrid.", translationDe: "Ich komme aus der Schweiz, wohne aber in Madrid." },
      { key: "2", sentence: "—¿De dónde eres? —Soy de Berna.", translationDe: "„Woher kommst du?“ „Ich komme aus Bern.“" },
      { key: "3", sentence: "Soy de un pueblo pequeño cerca de Zúrich.", translationDe: "Ich komme aus einem kleinen Dorf in der Nähe von Zürich." },
    ],
  },
  {
    key: "por-la-manana",
    answer: "por la mañana",
    meaningDe: "am Morgen, vormittags",
    patternKey: "por_para",
    variants: [],
    contexts: [
      { key: "1", sentence: "Trabajo por la mañana y estudio por la tarde.", translationDe: "Ich arbeite vormittags und lerne nachmittags." },
      { key: "2", sentence: "¿Quedamos mañana por la mañana?", translationDe: "Treffen wir uns morgen Vormittag?" },
      { key: "3", sentence: "Siempre tomo café por la mañana.", translationDe: "Ich trinke morgens immer Kaffee." },
    ],
  },
  {
    key: "para-mi",
    answer: "para mí",
    meaningDe: "für mich; meiner Meinung nach",
    patternKey: "por_para",
    variants: [],
    contexts: [
      { key: "1", sentence: "Para mí, un café con leche, por favor.", translationDe: "Für mich einen Milchkaffee, bitte." },
      { key: "2", sentence: "Para mí, el piso es demasiado caro.", translationDe: "Für mich ist die Wohnung zu teuer." },
      { key: "3", sentence: "¿Este regalo es para mí?", translationDe: "Ist dieses Geschenk für mich?" },
    ],
  },
  {
    key: "hace-calor",
    answer: "hace calor",
    meaningDe: "es ist heiß",
    patternKey: null,
    variants: [],
    contexts: [
      { key: "1", sentence: "En agosto hace calor en Sevilla.", translationDe: "Im August ist es heiß in Sevilla." },
      { key: "2", sentence: "Abre la ventana, que hace calor.", translationDe: "Mach das Fenster auf, es ist heiß." },
      { key: "3", sentence: "Si mañana hace calor, vamos a la playa.", translationDe: "Wenn es morgen heiß ist, gehen wir an den Strand." },
    ],
  },
  {
    key: "cuanto-cuesta",
    answer: "cuánto cuesta",
    meaningDe: "wie viel kostet",
    patternKey: null,
    variants: [],
    contexts: [
      { key: "1", sentence: "¿Cuánto cuesta este abrigo?", translationDe: "Wie viel kostet dieser Mantel?" },
      { key: "2", sentence: "¿Cuánto cuesta el billete a Valencia?", translationDe: "Wie viel kostet das Ticket nach Valencia?" },
      { key: "3", sentence: "Perdone, ¿cuánto cuesta el alquiler al mes?", translationDe: "Entschuldigung, wie viel kostet die Miete im Monat?" },
    ],
  },
  {
    key: "el-piso",
    answer: "el piso",
    meaningDe: "die Wohnung (Spanien)",
    patternKey: null,
    variants: ["es-ES"],
    contexts: [
      { key: "1", sentence: "El piso tiene dos habitaciones y un balcón.", translationDe: "Die Wohnung hat zwei Zimmer und einen Balkon." },
      { key: "2", sentence: "¿Está amueblado el piso?", translationDe: "Ist die Wohnung möbliert?" },
      { key: "3", sentence: "Me gusta mucho el piso, pero es un poco caro.", translationDe: "Die Wohnung gefällt mir sehr, aber sie ist etwas teuer." },
    ],
  },
  {
    key: "la-cuenta",
    answer: "la cuenta",
    meaningDe: "die Rechnung (im Lokal)",
    patternKey: null,
    variants: [],
    contexts: [
      { key: "1", sentence: "¿Nos trae la cuenta, por favor?", translationDe: "Bringen Sie uns bitte die Rechnung?" },
      { key: "2", sentence: "Perdone, creo que la cuenta no está bien.", translationDe: "Entschuldigung, ich glaube, die Rechnung stimmt nicht." },
      { key: "3", sentence: "Hoy pago yo la cuenta.", translationDe: "Heute zahle ich die Rechnung." },
    ],
  },
  {
    key: "acabar-de",
    answer: "acabo de",
    meaningDe: "ich habe gerade (eben) …",
    patternKey: null,
    variants: [],
    contexts: [
      { key: "1", sentence: "Acabo de llegar a casa.", translationDe: "Ich bin gerade nach Hause gekommen." },
      { key: "2", sentence: "Perdona, acabo de ver tu mensaje.", translationDe: "Entschuldige, ich habe gerade deine Nachricht gesehen." },
      { key: "3", sentence: "No, gracias, acabo de comer.", translationDe: "Nein danke, ich habe gerade gegessen." },
    ],
  },
];

/** All seed chunks in introduction order. */
export const seedChunks: SeedChunk[] = [...starterChunks, ...seedChunksA1A2];
