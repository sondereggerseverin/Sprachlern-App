export interface Scenario {
  key: string;
  titleDe: string;
  cefr: "A1" | "A2" | "B1";
  missionDe: string;
  /** Who the AI plays, in Spanish, so it stays in role and in the language. */
  persona: string;
  /** What the partner says first. */
  opening: string;
  successCriteria: string[];
  /** Chunks worth using; shown in the briefing. */
  targetChunks: string[];
}

export const scenarios: Scenario[] = [
  {
    key: "bar-pedir",
    titleDe: "Im Café bestellen",
    cefr: "A1",
    missionDe: "Bestelle ein Getränk und etwas zu essen, frag nach dem Preis und bezahle mit Karte.",
    persona: "Eres Javi, camarero en un bar de barrio en Madrid. Eres simpático y algo rápido. Hay café, cañas, bocadillos y tortilla.",
    opening: "¡Buenas! ¿Qué te pongo?",
    successCriteria: ["Pide una bebida", "Pide algo de comer", "Pregunta cuánto cuesta", "Paga con tarjeta"],
    targetChunks: ["para mí", "me pone", "cuánto cuesta", "la cuenta", "con tarjeta"],
  },
  {
    key: "piso-visita",
    titleDe: "Wohnung besichtigen",
    cefr: "A2",
    missionDe: "Du besichtigst eine Wohnung. Finde heraus, was die Miete kostet, ob sie möbliert ist und ab wann sie frei ist. Vereinbare einen zweiten Termin.",
    persona: "Eres Marta, agente inmobiliaria. Enseñas un piso de dos habitaciones en Lavapiés, 950 euros al mes, sin amueblar, libre desde el 1 de marzo.",
    opening: "Hola, buenas tardes. Tú eres quien llamó por el piso, ¿verdad? Pasa, pasa.",
    successCriteria: ["Pregunta por el alquiler", "Pregunta si está amueblado", "Pregunta desde cuándo está libre", "Queda para otra cita"],
    targetChunks: ["me gustaría", "cuánto cuesta", "el piso", "está amueblado"],
  },
  {
    key: "medico",
    titleDe: "Beim Arzt",
    cefr: "A2",
    missionDe: "Erkläre der Ärztin deine Beschwerden: seit wann, wo es weh tut und was du schon genommen hast. Frag, wie du das Medikament nehmen sollst.",
    persona: "Eres la doctora Ruiz en un centro de salud. Eres amable y haces preguntas cortas y claras.",
    opening: "Buenos días, siéntese. Cuénteme, ¿qué le pasa?",
    successCriteria: ["Describe los síntomas", "Dice desde cuándo", "Pregunta cómo tomar la medicina"],
    targetChunks: ["me duele", "estoy", "desde hace", "tengo que"],
  },
  {
    key: "reclamacion",
    titleDe: "Reklamation im Laden",
    cefr: "B1",
    missionDe: "Die Jacke, die du letzte Woche gekauft hast, hat einen Riss. Du willst dein Geld zurück, nicht nur einen Gutschein. Bleib höflich, aber bestimmt.",
    persona: "Eres Lucía, dependienta de una tienda de ropa. La política de la tienda es dar un vale, pero si el cliente insiste con buenos argumentos, puedes devolver el dinero.",
    opening: "Hola, ¿en qué te puedo ayudar?",
    successCriteria: ["Explica el problema", "Pide la devolución del dinero", "Rechaza el vale con argumentos", "Llega a un acuerdo"],
    targetChunks: ["me gustaría", "acabo de", "la verdad es que"],
  },
  {
    key: "smalltalk-bar",
    titleDe: "Smalltalk in der Bar",
    cefr: "A2",
    missionDe: "Lerne in einer Bar jemanden kennen. Erzähl, woher du kommst und was du in Spanien machst, und finde zwei Dinge über die andere Person heraus.",
    persona: "Eres Dani, 29 años, de Sevilla, trabajas de diseñador y te encanta el fútbol y la música en directo. Eres abierto y curioso.",
    opening: "¡Oye! Perdona, ¿esta silla está libre? ... Por cierto, tú no eres de aquí, ¿no?",
    successCriteria: ["Dice de dónde es", "Explica qué hace en España", "Hace al menos dos preguntas"],
    targetChunks: ["soy de", "estoy aquí", "me gusta", "y tú"],
  },
  {
    key: "restaurante-reserva",
    titleDe: "Tisch reservieren am Telefon",
    cefr: "A2",
    missionDe: "Ruf im Restaurant an und reserviere einen Tisch für vier Personen am Samstagabend. Frag nach einem Tisch auf der Terrasse.",
    persona: "Eres Pepe, del restaurante Casa Lola. El sábado a las nueve está lleno, pero a las nueve y media hay mesa, en la terraza solo a las diez.",
    opening: "Casa Lola, dígame.",
    successCriteria: ["Pide una mesa para cuatro", "Acepta o negocia una hora", "Pregunta por la terraza", "Da su nombre"],
    targetChunks: ["me gustaría reservar", "para cuatro", "a las"],
  },
  {
    key: "direcciones",
    titleDe: "Nach dem Weg fragen",
    cefr: "A1",
    missionDe: "Du suchst die nächste Apotheke. Frag eine Passantin nach dem Weg und vergewissere dich, dass du alles richtig verstanden hast.",
    persona: "Eres una señora mayor muy amable que conoce bien el barrio. La farmacia está a cinco minutos: todo recto, la segunda a la derecha, al lado del banco.",
    opening: "¿Sí? ¿Te puedo ayudar en algo, hijo?",
    successCriteria: ["Pregunta dónde está la farmacia", "Repite el camino para confirmar", "Da las gracias"],
    targetChunks: ["dónde está", "todo recto", "a la derecha"],
  },
  {
    key: "casero-llamada",
    titleDe: "Telefonat mit dem Vermieter",
    cefr: "B1",
    missionDe: "In deiner Wohnung funktioniert die Heizung nicht. Ruf den Vermieter an, schildere das Problem und vereinbare, wann der Techniker kommt.",
    persona: "Eres Don Ramón, el casero. Eres un poco despistado y propones primero esperar unos días, pero aceptas mandar un técnico si el inquilino insiste.",
    opening: "¿Diga? Ah, hola, ¿qué tal todo por el piso?",
    successCriteria: ["Explica el problema", "Insiste en una solución rápida", "Acuerda día y hora"],
    targetChunks: ["no funciona", "tengo que", "me gustaría que"],
  },
];
