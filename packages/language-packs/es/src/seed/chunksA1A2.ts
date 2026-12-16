import type { SeedChunk } from "@sprachlern/schema";

type Ctx = [sentence: string, translationDe: string];

const chunk = (
  key: string,
  answer: string,
  meaningDe: string,
  contexts: [Ctx, Ctx, Ctx],
  opts: { patternKey?: string; variants?: string[] } = {},
): SeedChunk => ({
  key,
  answer,
  meaningDe,
  patternKey: opts.patternKey ?? null,
  variants: opts.variants ?? [],
  contexts: contexts.map(([sentence, translationDe], i) => ({ key: String(i + 1), sentence, translationDe })),
});

/**
 * Second batch of high-frequency A1–A2 chunks: survival phrases, time and place,
 * opinions, the first past tenses and subjunctive triggers. Order = introduction order.
 */
export const seedChunksA1A2: SeedChunk[] = [
  chunk("me-llamo", "me llamo", "ich heisse", [
    ["Hola, me llamo Laura.", "Hallo, ich heisse Laura."],
    ["Me llamo Marc y soy de Basilea.", "Ich heisse Marc und komme aus Basel."],
    ["Me llamo Ana, ¿y tú?", "Ich heisse Ana, und du?"],
  ]),
  chunk("que-tal", "qué tal", "wie geht's / wie war", [
    ["Hola, ¿qué tal?", "Hallo, wie geht's?"],
    ["¿Qué tal el fin de semana?", "Wie war das Wochenende?"],
    ["¿Qué tal la comida en ese restaurante?", "Wie ist das Essen in diesem Restaurant?"],
  ]),
  chunk("mucho-gusto", "mucho gusto", "freut mich", [
    ["Mucho gusto, soy Pedro.", "Freut mich, ich bin Pedro."],
    ["—Te presento a mi hermana. —Mucho gusto.", "„Ich stelle dir meine Schwester vor.“ „Freut mich.“"],
    ["Mucho gusto en conocerte.", "Freut mich, dich kennenzulernen."],
  ]),
  chunk("hay", "hay", "es gibt", [
    ["¿Hay un supermercado por aquí?", "Gibt es hier in der Nähe einen Supermarkt?"],
    ["En la nevera no hay leche.", "Im Kühlschrank ist keine Milch."],
    ["Hoy hay mucha gente en el centro.", "Heute sind viele Leute im Zentrum."],
  ]),
  chunk("quiero", "quiero", "ich will / ich möchte", [
    ["Quiero aprender español este año.", "Ich will dieses Jahr Spanisch lernen."],
    ["No quiero llegar tarde.", "Ich will nicht zu spät kommen."],
    ["Quiero un vaso de agua, por favor.", "Ich möchte ein Glas Wasser, bitte."],
  ]),
  chunk("puedo", "puedo", "ich kann / darf ich", [
    ["¿Puedo pagar con tarjeta?", "Kann ich mit Karte zahlen?"],
    ["Hoy no puedo, tengo mucho trabajo.", "Heute kann ich nicht, ich habe viel Arbeit."],
    ["¿Puedo abrir la ventana?", "Darf ich das Fenster öffnen?"],
  ]),
  chunk("necesito", "necesito", "ich brauche", [
    ["Necesito ayuda con esta maleta.", "Ich brauche Hilfe mit diesem Koffer."],
    ["Necesito dormir más.", "Ich muss mehr schlafen."],
    ["Para el viaje necesito un pasaporte nuevo.", "Für die Reise brauche ich einen neuen Pass."],
  ]),
  chunk("voy-a", "voy a", "ich werde (gleich) / ich gehe ... zu", [
    ["Mañana voy a visitar a mis abuelos.", "Morgen besuche ich meine Grosseltern."],
    ["Esta noche voy a cocinar pasta.", "Heute Abend koche ich Pasta."],
    ["Creo que voy a llegar un poco tarde.", "Ich glaube, ich komme etwas zu spät."],
  ]),
  chunk("no-entiendo", "no entiendo", "ich verstehe nicht", [
    ["Perdone, no entiendo la pregunta.", "Entschuldigung, ich verstehe die Frage nicht."],
    ["No entiendo por qué está cerrado.", "Ich verstehe nicht, warum geschlossen ist."],
    ["Lo siento, no entiendo muy bien.", "Tut mir leid, ich verstehe nicht sehr gut."],
  ]),
  chunk("mas-despacio", "más despacio", "langsamer", [
    ["¿Puede hablar más despacio, por favor?", "Können Sie bitte langsamer sprechen?"],
    ["Habla más despacio, que no te entiendo.", "Sprich langsamer, ich verstehe dich nicht."],
    ["Conduce más despacio, que llueve.", "Fahr langsamer, es regnet."],
  ]),
  chunk("otra-vez", "otra vez", "noch einmal", [
    ["¿Puede repetirlo otra vez?", "Können Sie es noch einmal wiederholen?"],
    ["¡Otra vez llego tarde!", "Ich komme schon wieder zu spät!"],
    ["Mañana lo intento otra vez.", "Morgen versuche ich es noch einmal."],
  ]),
  chunk("lo-siento", "lo siento", "es tut mir leid", [
    ["Lo siento, no lo sabía.", "Tut mir leid, das wusste ich nicht."],
    ["Lo siento mucho, el tren llegó tarde.", "Es tut mir sehr leid, der Zug kam zu spät."],
    ["Lo siento, no tengo cambio.", "Tut mir leid, ich habe kein Kleingeld."],
  ]),
  chunk("a-que-hora", "a qué hora", "um wie viel Uhr", [
    ["¿A qué hora abre la farmacia?", "Um wie viel Uhr öffnet die Apotheke?"],
    ["¿A qué hora sale el autobús?", "Um wie viel Uhr fährt der Bus ab?"],
    ["¿A qué hora quedamos mañana?", "Um wie viel Uhr treffen wir uns morgen?"],
  ]),
  chunk("a-las", "a las", "um (Uhrzeit)", [
    ["Quedamos a las ocho delante del cine.", "Wir treffen uns um acht vor dem Kino."],
    ["La tienda abre a las diez.", "Der Laden öffnet um zehn."],
    ["El tren sale a las tres y media.", "Der Zug fährt um halb vier ab."],
  ]),
  chunk("a-la-derecha", "a la derecha", "rechts", [
    ["La farmacia está a la derecha.", "Die Apotheke ist rechts."],
    ["Gire a la derecha en el semáforo.", "Biegen Sie an der Ampel rechts ab."],
    ["El baño está al fondo a la derecha.", "Die Toilette ist hinten rechts."],
  ]),
  chunk("a-la-izquierda", "a la izquierda", "links", [
    ["El banco está a la izquierda de la iglesia.", "Die Bank ist links von der Kirche."],
    ["Después del puente, gire a la izquierda.", "Nach der Brücke biegen Sie links ab."],
    ["Mi casa es la segunda a la izquierda.", "Mein Haus ist das zweite links."],
  ]),
  chunk("cerca-de", "cerca de", "in der Nähe von", [
    ["Vivo cerca de la playa.", "Ich wohne in der Nähe des Strandes."],
    ["¿Hay un cajero cerca de aquí?", "Gibt es hier in der Nähe einen Geldautomaten?"],
    ["El hotel está cerca de la estación.", "Das Hotel ist in der Nähe des Bahnhofs."],
  ]),
  chunk("lejos-de", "lejos de", "weit weg von", [
    ["El aeropuerto está lejos de la ciudad.", "Der Flughafen ist weit weg von der Stadt."],
    ["No vivo lejos de aquí.", "Ich wohne nicht weit von hier."],
    ["Mi familia vive lejos de la costa.", "Meine Familie wohnt weit weg von der Küste."],
  ]),
  chunk("me-gusta", "me gusta", "mir gefällt / ich mag", [
    ["Me gusta mucho cocinar.", "Ich koche sehr gern."],
    ["No me gusta el café sin azúcar.", "Ich mag keinen Kaffee ohne Zucker."],
    ["Me gusta este barrio, es muy tranquilo.", "Mir gefällt dieses Viertel, es ist sehr ruhig."],
  ]),
  chunk("me-encanta", "me encanta", "ich liebe / es gefällt mir sehr", [
    ["Me encanta esta canción.", "Ich liebe dieses Lied."],
    ["Me encanta viajar en tren.", "Ich reise sehr gern mit dem Zug."],
    ["Me encanta la comida mexicana.", "Ich liebe mexikanisches Essen."],
  ]),
  chunk("me-duele", "me duele", "mir tut ... weh", [
    ["Me duele la cabeza.", "Ich habe Kopfschmerzen."],
    ["Me duele mucho la espalda.", "Mein Rücken tut sehr weh."],
    ["Desde ayer me duele la garganta.", "Seit gestern tut mir der Hals weh."],
  ]),
  chunk("tengo-hambre", "tengo hambre", "ich habe Hunger", [
    ["Tengo hambre, ¿comemos algo?", "Ich habe Hunger, essen wir etwas?"],
    ["Todavía no tengo hambre.", "Ich habe noch keinen Hunger."],
    ["Después de nadar siempre tengo hambre.", "Nach dem Schwimmen habe ich immer Hunger."],
  ]),
  chunk("tengo-ganas-de", "tengo ganas de", "ich habe Lust auf / zu", [
    ["Tengo ganas de ir a la playa.", "Ich habe Lust, an den Strand zu gehen."],
    ["Hoy no tengo ganas de cocinar.", "Heute habe ich keine Lust zu kochen."],
    ["Tengo ganas de verte.", "Ich freue mich darauf, dich zu sehen."],
  ]),
  chunk("hay-que", "hay que", "man muss", [
    ["Hay que reservar con antelación.", "Man muss im Voraus reservieren."],
    ["Para entrar hay que enseñar el pasaporte.", "Um hineinzukommen, muss man den Pass zeigen."],
    ["Con los niños hay que tener paciencia.", "Mit Kindern muss man Geduld haben."],
  ]),
  chunk("se-puede", "se puede", "kann man / darf man", [
    ["¿Se puede pagar con tarjeta?", "Kann man mit Karte zahlen?"],
    ["Aquí no se puede fumar.", "Hier darf man nicht rauchen."],
    ["¿Se puede aparcar en esta calle?", "Darf man in dieser Strasse parken?"],
  ]),
  chunk("a-veces", "a veces", "manchmal", [
    ["A veces trabajo desde casa.", "Manchmal arbeite ich von zu Hause."],
    ["En noviembre a veces llueve mucho.", "Im November regnet es manchmal viel."],
    ["Voy al gimnasio a veces, no siempre.", "Ich gehe manchmal ins Fitnessstudio, nicht immer."],
  ]),
  chunk("todos-los-dias", "todos los días", "jeden Tag", [
    ["Camino al trabajo todos los días.", "Ich gehe jeden Tag zu Fuss zur Arbeit."],
    ["Todos los días hablo un poco de español.", "Jeden Tag spreche ich ein bisschen Spanisch."],
    ["Mi hermano me llama todos los días.", "Mein Bruder ruft mich jeden Tag an."],
  ]),
  chunk("ahora-mismo", "ahora mismo", "gerade jetzt / sofort", [
    ["Ahora mismo no puedo hablar.", "Gerade kann ich nicht sprechen."],
    ["Voy ahora mismo.", "Ich komme sofort."],
    ["La directora está ocupada ahora mismo.", "Die Direktorin ist gerade beschäftigt."],
  ]),
  chunk("dentro-de", "dentro de", "in (Zeitspanne)", [
    ["El tren sale dentro de diez minutos.", "Der Zug fährt in zehn Minuten ab."],
    ["Vuelvo dentro de una hora.", "Ich bin in einer Stunde zurück."],
    ["Dentro de dos semanas empiezo un trabajo nuevo.", "In zwei Wochen beginne ich eine neue Arbeit."],
  ]),
  chunk("desde-hace", "desde hace", "seit (Zeitspanne)", [
    ["Vivo aquí desde hace tres años.", "Ich wohne seit drei Jahren hier."],
    ["Estudio español desde hace seis meses.", "Ich lerne seit sechs Monaten Spanisch."],
    ["No lo veo desde hace mucho tiempo.", "Ich sehe ihn schon lange nicht mehr."],
  ]),
  chunk("de-acuerdo", "de acuerdo", "einverstanden", [
    ["Estoy de acuerdo contigo.", "Ich bin mit dir einverstanden."],
    ["—¿Quedamos a las ocho? —De acuerdo.", "„Treffen wir uns um acht?“ „Einverstanden.“"],
    ["No estoy de acuerdo con el precio.", "Mit dem Preis bin ich nicht einverstanden."],
  ]),
  chunk("tienes-razon", "tienes razón", "du hast recht", [
    ["Tienes razón, es demasiado caro.", "Du hast recht, es ist zu teuer."],
    ["Creo que tienes razón.", "Ich glaube, du hast recht."],
    ["Sí, tienes razón, me equivoqué.", "Ja, du hast recht, ich habe mich geirrt."],
  ]),
  chunk("me-parece", "me parece", "ich finde / mir scheint", [
    ["Me parece una buena idea.", "Ich finde das eine gute Idee."],
    ["Me parece que va a llover.", "Mir scheint, es wird regnen."],
    ["El precio me parece un poco alto.", "Der Preis scheint mir etwas hoch."],
  ]),
  chunk("es-que", "es que", "es ist nämlich so, dass", [
    ["Es que no tengo tiempo.", "Ich habe nämlich keine Zeit."],
    ["Perdona, es que estoy muy cansado.", "Entschuldige, ich bin nämlich sehr müde."],
    ["No voy, es que mañana trabajo.", "Ich gehe nicht, ich arbeite nämlich morgen."],
  ]),
  chunk("por-eso", "por eso", "deshalb", [
    ["Llovía, por eso no salimos.", "Es regnete, deshalb gingen wir nicht hinaus."],
    ["Está enfermo, por eso no viene.", "Er ist krank, deshalb kommt er nicht."],
    ["Me encanta viajar, por eso aprendo idiomas.", "Ich reise sehr gern, deshalb lerne ich Sprachen."],
  ], { patternKey: "por_para" }),
  chunk("esta-bien", "está bien", "ist in Ordnung", [
    ["Está bien, no pasa nada.", "Ist in Ordnung, macht nichts."],
    ["¿Está bien si pago mañana?", "Ist es in Ordnung, wenn ich morgen zahle?"],
    ["Gracias, todo está bien.", "Danke, alles ist in Ordnung."],
  ], { patternKey: "ser_estar" }),
  chunk("es-muy", "es muy", "ist sehr (Eigenschaft)", [
    ["Mi jefe es muy simpático.", "Mein Chef ist sehr sympathisch."],
    ["Esta ciudad es muy tranquila.", "Diese Stadt ist sehr ruhig."],
    ["El examen es muy difícil.", "Die Prüfung ist sehr schwierig."],
  ], { patternKey: "ser_estar" }),
  chunk("esta-cerrado", "está cerrado", "ist geschlossen", [
    ["El museo está cerrado los lunes.", "Das Museum ist montags geschlossen."],
    ["Lo siento, el restaurante está cerrado.", "Tut mir leid, das Restaurant ist geschlossen."],
    ["¿Por qué está cerrado el banco hoy?", "Warum ist die Bank heute geschlossen?"],
  ], { patternKey: "ser_estar" }),
  chunk("todavia-no", "todavía no", "noch nicht", [
    ["Todavía no he comido.", "Ich habe noch nicht gegessen."],
    ["—¿Has terminado? —Todavía no.", "„Bist du fertig?“ „Noch nicht.“"],
    ["Todavía no conozco Barcelona.", "Ich kenne Barcelona noch nicht."],
  ]),
  chunk("nunca-he-estado", "nunca he estado", "ich war noch nie", [
    ["Nunca he estado en México.", "Ich war noch nie in Mexiko."],
    ["Nunca he estado en un concierto tan grande.", "Ich war noch nie an einem so grossen Konzert."],
    ["Es raro, pero nunca he estado en Italia.", "Seltsam, aber ich war noch nie in Italien."],
  ]),
  chunk("fui", "fui", "ich ging / ich war (einmalig, abgeschlossen)", [
    ["Ayer fui al médico.", "Gestern ging ich zum Arzt."],
    ["El verano pasado fui a Lisboa.", "Letzten Sommer bin ich nach Lissabon gereist."],
    ["El sábado fui al cine con unos amigos.", "Am Samstag ging ich mit Freunden ins Kino."],
  ], { patternKey: "indefinido_imperfecto" }),
  chunk("cuando-era", "cuando era", "als ich ... war (früher)", [
    ["Cuando era niño, vivía en el campo.", "Als ich ein Kind war, lebte ich auf dem Land."],
    ["Cuando era joven, jugaba al fútbol.", "Als ich jung war, spielte ich Fussball."],
    ["Cuando era pequeña, tenía un perro.", "Als ich klein war, hatte ich einen Hund."],
  ], { patternKey: "indefinido_imperfecto" }),
  chunk("se-me-olvido", "se me olvidó", "ich habe vergessen", [
    ["Se me olvidó la llave.", "Ich habe den Schlüssel vergessen."],
    ["Perdona, se me olvidó llamarte.", "Entschuldige, ich habe vergessen, dich anzurufen."],
    ["Se me olvidó el nombre del restaurante.", "Ich habe den Namen des Restaurants vergessen."],
  ]),
  chunk("ojala", "ojalá", "hoffentlich", [
    ["Ojalá haga sol mañana.", "Hoffentlich scheint morgen die Sonne."],
    ["Ojalá nos veamos pronto.", "Hoffentlich sehen wir uns bald."],
    ["Ojalá tengas suerte en el examen.", "Ich wünsche dir Glück bei der Prüfung."],
  ], { patternKey: "subjuntivo_triggers" }),
  chunk("quiero-que", "quiero que", "ich will, dass", [
    ["Quiero que vengas a la fiesta.", "Ich will, dass du zur Party kommst."],
    ["No quiero que llegues tarde.", "Ich will nicht, dass du zu spät kommst."],
    ["Quiero que me llames mañana.", "Ich will, dass du mich morgen anrufst."],
  ], { patternKey: "subjuntivo_triggers" }),
  chunk("cuando-llegues", "cuando llegues", "wenn du ankommst", [
    ["Llámame cuando llegues a casa.", "Ruf mich an, wenn du zu Hause ankommst."],
    ["Cuando llegues, escríbeme un mensaje.", "Wenn du ankommst, schreib mir eine Nachricht."],
    ["Avísame cuando llegues al hotel.", "Sag mir Bescheid, wenn du im Hotel ankommst."],
  ], { patternKey: "subjuntivo_triggers" }),
  // Variant pairs: same meaning, regional word.
  chunk("vale", "vale", "okay (Spanien)", [
    ["—¿Nos vemos a las ocho? —Vale.", "„Sehen wir uns um acht?“ „Okay.“"],
    ["Vale, te espero aquí.", "Okay, ich warte hier auf dich."],
    ["Vale, pues mañana te llamo.", "Okay, dann rufe ich dich morgen an."],
  ], { variants: ["es-ES"] }),
  chunk("el-movil", "el móvil", "das Handy (Spanien)", [
    ["Me he dejado el móvil en casa.", "Ich habe das Handy zu Hause gelassen."],
    ["Se me ha roto el móvil.", "Mein Handy ist kaputtgegangen."],
    ["¿Has visto el móvil? No lo encuentro.", "Hast du das Handy gesehen? Ich finde es nicht."],
  ], { variants: ["es-ES"] }),
  chunk("el-celular", "el celular", "das Handy (Lateinamerika)", [
    ["Dejé el celular en la casa.", "Ich habe das Handy zu Hause gelassen."],
    ["Se me rompió el celular.", "Mein Handy ist kaputtgegangen."],
    ["¿Viste el celular? No lo encuentro.", "Hast du das Handy gesehen? Ich finde es nicht."],
  ], { variants: ["es-419"] }),
  chunk("el-coche", "el coche", "das Auto (Spanien)", [
    ["Hoy no uso el coche, voy en bici.", "Heute nehme ich nicht das Auto, ich fahre Velo."],
    ["Aparco el coche delante de casa.", "Ich parke das Auto vor dem Haus."],
    ["¿Dónde has dejado el coche?", "Wo hast du das Auto abgestellt?"],
  ], { variants: ["es-ES"] }),
  chunk("el-carro", "el carro", "das Auto (Lateinamerika)", [
    ["Hoy no uso el carro, voy en bicicleta.", "Heute nehme ich nicht das Auto, ich fahre Velo."],
    ["Estaciono el carro frente a la casa.", "Ich parke das Auto vor dem Haus."],
    ["¿Dónde dejaste el carro?", "Wo hast du das Auto abgestellt?"],
  ], { variants: ["es-419"] }),
  chunk("quereis", "queréis", "wollt ihr (Spanien)", [
    ["¿Qué queréis tomar?", "Was wollt ihr trinken?"],
    ["Si queréis, cenamos juntos.", "Wenn ihr wollt, essen wir zusammen zu Abend."],
    ["¿Queréis venir con nosotros?", "Wollt ihr mit uns kommen?"],
  ], { variants: ["es-ES"] }),
  chunk("quieren", "quieren", "wollt ihr (Lateinamerika, ustedes)", [
    ["¿Qué quieren tomar?", "Was wollt ihr trinken?"],
    ["Si quieren, cenamos juntos.", "Wenn ihr wollt, essen wir zusammen zu Abend."],
    ["¿Quieren venir con nosotros?", "Wollt ihr mit uns kommen?"],
  ], { variants: ["es-419"] }),
];
