/**
 * Guided speaking dialogues: offline output practice for the studio scenarios when
 * no AI partner is available. The partner line is played, the learner gets the
 * task in German and says the answer; speech recognition compares it with the
 * model answers. Several model answers per turn, since there is rarely one right way.
 */
export interface GuidedTurn {
  partner: string;
  partnerDe: string;
  taskDe: string;
  /** Model answers, first = shown as the suggested phrasing. */
  answers: string[];
}

export interface GuidedDialogue {
  scenarioKey: string;
  turns: GuidedTurn[];
  closing: string;
}

const t = (partner: string, partnerDe: string, taskDe: string, ...answers: string[]): GuidedTurn => ({
  partner,
  partnerDe,
  taskDe,
  answers,
});

export const guidedDialogues: GuidedDialogue[] = [
  {
    scenarioKey: "bar-pedir",
    turns: [
      t("¡Buenas! ¿Qué te pongo?", "Hallo! Was darf's sein?", "Bestelle einen Milchkaffee.",
        "Para mí, un café con leche, por favor.", "Un café con leche, por favor.", "Me pone un café con leche, por favor."),
      t("Muy bien. ¿Algo de comer?", "Sehr gut. Etwas zu essen?", "Bestelle ein Stück Tortilla.",
        "Sí, un trozo de tortilla, por favor.", "Sí, una tortilla, por favor.", "Me gustaría un trozo de tortilla."),
      t("Aquí tienes. ¿Algo más?", "Bitte schön. Sonst noch etwas?", "Sag nein danke und frag, was es kostet.",
        "No, gracias. ¿Cuánto es?", "No, gracias. ¿Cuánto cuesta?"),
      t("Son cinco euros con cincuenta.", "Das macht fünf Euro fünfzig.", "Frag, ob du mit Karte zahlen kannst.",
        "¿Puedo pagar con tarjeta?", "¿Se puede pagar con tarjeta?"),
    ],
    closing: "¡Claro! Pasa la tarjeta por aquí. ¡Gracias, hasta luego!",
  },
  {
    scenarioKey: "direcciones",
    turns: [
      t("¿Sí? ¿Te puedo ayudar?", "Ja? Kann ich dir helfen?", "Frag höflich, wo der Bahnhof ist.",
        "Perdone, ¿dónde está la estación?", "Perdona, ¿dónde está la estación?"),
      t("¿La estación? Está un poco lejos.", "Der Bahnhof? Er ist etwas weit weg.", "Frag, ob man zu Fuss gehen kann.",
        "¿Se puede ir andando?", "¿Puedo ir a pie?", "¿Se puede ir a pie?"),
      t("Sí, unos quince minutos. Sigue todo recto y en el semáforo gira a la derecha.",
        "Ja, etwa fünfzehn Minuten. Immer geradeaus und an der Ampel rechts.", "Wiederhole: an der Ampel rechts.",
        "En el semáforo a la derecha.", "Vale, en el semáforo a la derecha."),
      t("Eso es. Luego la ves enfrente.", "Genau. Dann siehst du ihn gegenüber.", "Bedanke dich herzlich.",
        "Muchas gracias.", "Muchas gracias, muy amable."),
    ],
    closing: "¡De nada! ¡Buen viaje!",
  },
  {
    scenarioKey: "medico",
    turns: [
      t("Buenos días. ¿Qué le pasa?", "Guten Tag. Was fehlt Ihnen?", "Sag, dass du Kopfschmerzen hast.",
        "Me duele la cabeza.", "Me duele mucho la cabeza.", "Tengo dolor de cabeza."),
      t("¿Desde cuándo?", "Seit wann?", "Sag: seit drei Tagen.",
        "Desde hace tres días.", "Hace tres días."),
      t("¿Tiene fiebre?", "Haben Sie Fieber?", "Sag, dass du kein Fieber hast, aber sehr müde bist.",
        "No tengo fiebre, pero estoy muy cansado.", "No tengo fiebre, pero estoy muy cansada.", "No, pero estoy muy cansado."),
      t("Bien. Le voy a dar unas pastillas.", "Gut. Ich gebe Ihnen Tabletten.", "Frag, wie oft du sie nehmen musst.",
        "¿Cuántas veces al día tengo que tomarlas?", "¿Cuántas veces tengo que tomarlas?"),
    ],
    closing: "Tres veces al día, después de comer. ¡Que se mejore!",
  },
  {
    scenarioKey: "restaurante-reserva",
    turns: [
      t("Restaurante La Plaza, ¿dígame?", "Restaurant La Plaza, ja bitte?", "Sag, dass du einen Tisch reservieren möchtest.",
        "Hola, me gustaría reservar una mesa.", "Buenas, quería reservar una mesa."),
      t("Muy bien. ¿Para cuántas personas?", "Gut. Für wie viele Personen?", "Für vier Personen, morgen Abend.",
        "Para cuatro personas, mañana por la noche.", "Para cuatro, mañana por la noche."),
      t("¿A qué hora?", "Um wie viel Uhr?", "Um halb neun.",
        "A las ocho y media.", "A las ocho y media, por favor."),
      t("Perfecto. ¿A nombre de quién?", "Perfekt. Auf welchen Namen?", "Auf deinen Namen (sag: A nombre de … und deinen Namen).",
        "A nombre de …"),
    ],
    closing: "Apuntado. Mesa para cuatro, mañana a las ocho y media. ¡Hasta mañana!",
  },
  {
    scenarioKey: "smalltalk-bar",
    turns: [
      t("Hola, ¿eres de aquí?", "Hallo, bist du von hier?", "Sag, dass du aus der Schweiz kommst.",
        "No, soy de Suiza.", "No, soy suizo.", "No, soy suiza."),
      t("¡Qué bien! ¿Y qué haces aquí?", "Toll! Und was machst du hier?", "Sag, dass du Spanisch lernst.",
        "Estoy aprendiendo español.", "Aprendo español."),
      t("Pues hablas muy bien. ¿Desde cuándo estudias?", "Du sprichst sehr gut. Seit wann lernst du?", "Seit sechs Monaten.",
        "Desde hace seis meses.", "Hace seis meses."),
      t("¿Y te gusta la ciudad?", "Und gefällt dir die Stadt?", "Sag, dass du sie liebst, besonders das Essen.",
        "Me encanta, sobre todo la comida.", "Sí, me encanta, sobre todo la comida."),
    ],
    closing: "¡A mí también! Oye, ¿quieres tomar algo?",
  },
  {
    scenarioKey: "piso-visita",
    turns: [
      t("Hola, pasa, pasa. Este es el piso.", "Hallo, komm rein. Das ist die Wohnung.", "Sag, dass sie dir sehr gefällt.",
        "Me gusta mucho.", "Me gusta mucho el piso."),
      t("¿Tienes alguna pregunta?", "Hast du Fragen?", "Frag, wie viel die Miete im Monat kostet.",
        "¿Cuánto cuesta el alquiler al mes?", "¿Cuánto es el alquiler al mes?"),
      t("Novecientos euros, con gastos incluidos.", "Neunhundert Euro, Nebenkosten inbegriffen.", "Frag, ob sie möbliert ist.",
        "¿Está amueblado?", "¿El piso está amueblado?"),
      t("Sí, tiene todos los muebles.", "Ja, alle Möbel sind da.", "Frag, ab wann sie frei ist.",
        "¿Desde cuándo está libre?", "¿Cuándo está libre?"),
    ],
    closing: "Desde el uno del mes que viene. ¡Llámame si te interesa!",
  },
];
