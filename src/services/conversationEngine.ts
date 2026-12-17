import { evaluatePronunciation, normalizeSpanish } from '../utils/spanishMatch';

export interface FreeChatScenario {
  id: string;
  title: string;
  shortLabel: string;
  settingDe: string;
  openingEs: string;
  openingDe: string;
  starterChips: string[];
}

export interface ChatMessage {
  id: string;
  sender: 'tutor' | 'user';
  textEs: string;
  translationDe?: string;
  coachingTipDe?: string | null;
}

export interface ChatReplyResult {
  replyEs: string;
  replyDe: string;
  coachingTipDe: string | null;
  suggestionChips: string[];
  usedAi: boolean;
}

export const FREE_CHAT_SCENARIOS: FreeChatScenario[] = [
  {
    id: 'cafe_madrid',
    title: 'Im Café in Madrid',
    shortLabel: 'Café',
    settingDe: 'Bestelle frei Getränke, Tapas oder frag nach Preisen und Empfehlungen.',
    openingEs: '¡Hola, buenos días! Bienvenido al café. ¿Qué te apetece tomar hoy?',
    openingDe: 'Hallo, guten Morgen! Willkommen im Café. Was möchtest du heute trinken/essen?',
    starterChips: [
      'Quiero un café con leche y un zumo, por favor.',
      '¿Qué hay hoy para desayunar?',
      '¿Cuánto cuesta una tortilla?',
    ],
  },
  {
    id: 'neue_freunde',
    title: 'Neue Freunde kennenlernen',
    shortLabel: 'Freunde',
    settingDe: 'Sprich frei über Name, Herkunft, Familie, Hobbys und Wochenendpläne.',
    openingEs: '¡Hola! Me llamo Lucía y soy de Valencia. ¿Cómo te llamas y de dónde eres?',
    openingDe: 'Hallo! Ich heiße Lucía und komme aus Valencia. Wie heißt du und woher kommst du?',
    starterChips: [
      'Hola, me llamo Alex y soy de Alemania.',
      'Vivo en Austria y estudio español.',
      'Me gusta mucho viajar y escuchar música.',
    ],
  },
  {
    id: 'hotel_checkin',
    title: 'Im Hotel & Unterwegs',
    shortLabel: 'Hotel',
    settingDe: 'Checke ein, frag nach dem Weg, Verkehrsmitteln oder deiner Reise.',
    openingEs: '¡Buenas tardes! ¿Tienes una reserva o buscas información sobre la ciudad?',
    openingDe: 'Guten Tag! Hast du eine Reservierung oder suchst du Infos über die Stadt?',
    starterChips: [
      'Sí, tengo una reserva para dos noches.',
      '¿Dónde está la estación de tren?',
      '¿Puedo ir a la playa en autobús?',
    ],
  },
  {
    id: 'freies_gespraech',
    title: 'Freies Gespräch (A1/A2)',
    shortLabel: 'Frei A1/A2',
    settingDe: 'Erzähle frei über heute, gestern, deinen Alltag oder deine Pläne.',
    openingEs: '¡Hola! ¿Qué tal estás hoy? ¿Qué has hecho esta semana o qué vas a hacer pronto?',
    openingDe: 'Hallo! Wie geht es dir heute? Was hast du diese Woche gemacht oder bald vor?',
    starterChips: [
      'Estoy muy bien. Hoy he estudiado español.',
      'El año pasado fui a España y lo pasé genial.',
      'El próximo mes voy a viajar a Madrid.',
    ],
  },
];

/**
 * Spots common German-to-Spanish learner mistakes and returns a short German coaching tip.
 */
export function evaluateGrammarCoaching(userEs: string): string | null {
  const norm = normalizeSpanish(userEs, false);
  if (!norm) return null;

  if (/\b(soy|eres|es|estoy)\s+\d+\s+anos?\b/.test(norm) || /\b(soy|estoy)\s+(veinte|diez|treinta|quince)\s+anos\b/.test(norm)) {
    return 'Für das Alter nutzt man im Spanischen „tener“ (Tengo … años), nicht „ser/estar“.';
  }
  if (/\b(es|son)\s+en\s+(el|la|los|las|mi|tu|madrid|espana|alemania|casa)\b/.test(norm)) {
    return 'Für Orte („wo ist etwas?“) verwendet man im Spanischen immer „estar“ (está / están en …), nicht „ser“.';
  }
  if (/\ba el\b/.test(norm)) {
    return 'Denk an die Verschmelzung: „a + el“ wird im Spanischen immer zu „al“.';
  }
  if (/\bde el\b/.test(norm)) {
    return 'Denk an die Verschmelzung: „de + el“ wird im Spanischen immer zu „del“.';
  }
  if (/\b(un|el)\s+agua\s+frio\b/.test(norm) || /\bagua\s+frio\b/.test(norm)) {
    return '„agua“ ist weiblich — deshalb sagt man „agua fría“ (mit -a am Adjektiv).';
  }
  if (/\bme gusta (los|las|mis|tus|unos|unas)\b/.test(norm)) {
    return 'Vor Plural-Wörtern wird „me gusta“ zu „me gustan“ (z. B. me gustan los libros).';
  }
  if (/\bme duele (los|las|mis|tus)\b/.test(norm)) {
    return 'Bei mehreren Körperteilen (Plural) nutzt man „me duelen“ statt „me duele“.';
  }
  if (/\bmas bueno\b/.test(norm)) {
    return 'Statt „más bueno“ sagt man auf Spanisch immer „mejor“ (besser).';
  }
  if (/\bmas malo\b/.test(norm)) {
    return 'Statt „más malo“ sagt man auf Spanisch immer „peor“ (schlechter).';
  }

  return null;
}

export function generateOfflineReply(
  scenarioId: string,
  userText: string,
  turnIndex: number
): ChatReplyResult {
  const norm = normalizeSpanish(userText, false);
  const coachingTipDe = evaluateGrammarCoaching(userText);

  if (/\b(adios|hasta luego|hasta manana|chao)\b/.test(norm)) {
    return {
      replyEs: '¡Ha sido un placer hablar contigo! ¡Hasta luego y mucho éxito con tu español!',
      replyDe: 'Es war mir eine Freude, mit dir zu sprechen! Bis später und viel Erfolg mit deinem Spanisch!',
      coachingTipDe,
      suggestionChips: ['¡Muchas gracias, hasta pronto!', '¡Adiós!'],
      usedAi: false,
    };
  }

  if (/\b(gracias|muchas gracias)\b/.test(norm) && norm.split(' ').length <= 4) {
    return {
      replyEs: '¡De nada! ¿Necesitas algo más o seguimos practicando?',
      replyDe: 'Gern geschehen! Brauchst du noch etwas oder üben wir weiter?',
      coachingTipDe,
      suggestionChips: ['Seguimos practicando, por favor.', '¿Qué haces este fin de semana?'],
      usedAi: false,
    };
  }

  if (/\b(me llamo|soy de|alemania|austria|suiza|vivo en)\b/.test(norm)) {
    return {
      replyEs: '¡Encantado! Qué bien que aprendas español. ¿Qué te gusta hacer en tu tiempo libre?',
      replyDe: 'Freut mich! Wie schön, dass du Spanisch lernst. Was machst du gerne in deiner Freizeit?',
      coachingTipDe,
      suggestionChips: [
        'Me gusta hacer deporte y escuchar música.',
        'Prefiero leer libros y viajar en tren.',
      ],
      usedAi: false,
    };
  }

  if (/\b(cafe|zumo|agua|pan|tortilla|fruta|quiero|pido|desayunar|cuenta)\b/.test(norm)) {
    if (/\b(cuenta|pagar)\b/.test(norm)) {
      return {
        replyEs: 'Aquí tiene la cuenta, son ocho euros. ¿Paga con tarjeta o en efectivo?',
        replyDe: 'Hier ist die Rechnung, das macht acht Euro. Zahlen Sie mit Karte oder bar?',
        coachingTipDe,
        suggestionChips: ['Pago con tarjeta, por favor. ¡Muchas gracias!', 'Aquí tiene, muchas gracias.'],
        usedAi: false,
      };
    }
    return {
      replyEs: '¡Perfecto, marcha enseguida! ¿Quieres algo más, como pan con tomate o fruta fresca?',
      replyDe: 'Perfekt, kommt sofort! Möchtest du noch etwas, wie Brot mit Tomate oder frisches Obst?',
      coachingTipDe,
      suggestionChips: [
        'Sí, también quiero fruta, por favor.',
        'No, gracias. ¿La cuenta, por favor?',
      ],
      usedAi: false,
    };
  }

  if (/\b(reserva|hotel|habitacion|maleta|equipaje|vuelo|billete)\b/.test(norm)) {
    return {
      replyEs: '¡Estupendo! Tu habitación está lista y es muy cómoda. ¿Quieres saber cómo ir al centro o a la playa?',
      replyDe: 'Wunderbar! Dein Zimmer ist fertig und sehr komfortabel. Möchtest du wissen, wie man ins Zentrum oder zum Strand kommt?',
      coachingTipDe,
      suggestionChips: [
        'Sí, ¿cómo voy a la playa?',
        '¿Dónde está la estación de metro?',
      ],
      usedAi: false,
    };
  }

  if (/\b(donde|estacion|metro|autobus|playa|izquierda|derecha|cerca|lejos)\b/.test(norm)) {
    return {
      replyEs: 'Está muy cerca: sigue todo recto por esta calle y gira a la derecha. Puedes ir a pie o en metro.',
      replyDe: 'Es ist ganz nah: geh immer geradeaus diese Straße entlang und biege rechts ab. Du kannst zu Fuß oder mit der U-Bahn fahren.',
      coachingTipDe,
      suggestionChips: [
        '¡Muchas gracias! Voy a pie.',
        '¿Cuánto cuesta el billete de metro?',
      ],
      usedAi: false,
    };
  }

  if (/\b(cuanto cuesta|cuestan|precio|caro|barato|camisa|chaqueta|zapatos)\b/.test(norm)) {
    return {
      replyEs: 'Cuesta veinte euros, es un precio muy bueno. ¿Prefieres el color azul o blanco?',
      replyDe: 'Es kostet zwanzig Euro, ein sehr guter Preis. Bevorzugst du Blau oder Weiß?',
      coachingTipDe,
      suggestionChips: ['Prefiero el color azul.', 'Me parece muy barato, lo compro.'],
      usedAi: false,
    };
  }

  if (/\b(he |has |hemos |ayer|anoche|fui|tuve|hice|visite|comi|ano pasado)\b/.test(norm)) {
    return {
      replyEs: '¡Qué interesante! ¿Y qué vas a hacer el próximo fin de semana?',
      replyDe: 'Wie interessant! Und was wirst du nächstes Wochenende machen?',
      coachingTipDe,
      suggestionChips: [
        'El fin de semana voy a descansar y leer.',
        'Voy a quedar con mis amigos en la plaza.',
      ],
      usedAi: false,
    };
  }

  if (/\b(voy a|proximo mes|pronto|sueno|proyecto|quiero)\b/.test(norm)) {
    return {
      replyEs: '¡Me parece un proyecto fantástico! Estoy seguro de que tendrás mucho éxito.',
      replyDe: 'Ich finde, das ist ein fantastisches Vorhaben! Ich bin sicher, du wirst viel Erfolg haben.',
      coachingTipDe,
      suggestionChips: [
        '¡Muchas gracias! Practico cada día.',
        '¿Y cuáles son tus planes?',
      ],
      usedAi: false,
    };
  }

  if (/\b(gusta|gustan|musica|deporte|leer|viajar|cine|sol|lluvia|frio|calor)\b/.test(norm)) {
    return {
      replyEs: '¡A mí también me encanta! En España hace mucho sol hoy, perfecto para salir a caminar.',
      replyDe: 'Ich liebe das auch! In Spanien scheint heute viel Sonne, perfekt zum Spazierengehen.',
      coachingTipDe,
      suggestionChips: [
        'Hoy aquí también hace buen tiempo.',
        'Prefiero viajar en tren que en coche.',
      ],
      usedAi: false,
    };
  }

  if (/\b(cabeza|espalda|estomago|duele|duelen|cansado|enfermo|fiebre|feliz)\b/.test(norm)) {
    return {
      replyEs: 'Espero que te sientas mejor pronto. Bebe mucha agua y descansa un poco hoy.',
      replyDe: 'Ich hoffe, es geht dir bald besser. Trink viel Wasser und ruh dich heute etwas aus.',
      coachingTipDe,
      suggestionChips: ['Gracias, hoy voy a descansar.', 'Ya estoy un poco mejor.'],
      usedAi: false,
    };
  }

  const scenarioFallbacks: Record<string, ChatReplyResult> = {
    cafe_madrid: {
      replyEs: '¡Claro! ¿Te apetece también probar nuestra tortilla española o prefieres algo dulce?',
      replyDe: 'Klar! Hast du auch Lust, unsere spanische Tortilla zu probieren, oder magst du lieber etwas Süßes?',
      coachingTipDe,
      suggestionChips: ['Sí, pido una tortilla, por favor.', 'Solo un café, gracias.'],
      usedAi: false,
    },
    neue_freunde: {
      replyEs: '¡Qué bien! ¿Has viajado alguna vez a España o te gustaría visitar Madrid pronto?',
      replyDe: 'Wie schön! Bist du schon einmal nach Spanien gereist oder möchtest du bald Madrid besuchen?',
      coachingTipDe,
      suggestionChips: ['Sí, ya he estado en España.', 'Todavía no, pero pronto voy a viajar allí.'],
      usedAi: false,
    },
    hotel_checkin: {
      replyEs: 'Perfecto. Si necesitas un mapa o recomendaciones de restaurantes, pregúntame sin problema.',
      replyDe: 'Perfekt. Wenn du eine Karte oder Restauranttipps brauchst, frag mich jederzeit.',
      coachingTipDe,
      suggestionChips: ['¿Hay un buen restaurante cerca?', 'Gracias, ¿dónde está el baño?'],
      usedAi: false,
    },
    freies_gespraech: {
      replyEs:
        turnIndex % 2 === 0
          ? '¡Muy bien dicho! Cuéntame más: ¿qué hiciste ayer por la tarde?'
          : '¡Genial! ¿Y qué planes tienes para mañana o para el próximo mes?',
      replyDe:
        turnIndex % 2 === 0
          ? 'Sehr gut gesagt! Erzähl mir mehr: was hast du gestern Nachmittag gemacht?'
          : 'Super! Und welche Pläne hast du für morgen oder nächsten Monat?',
      coachingTipDe,
      suggestionChips: [
        'Ayer trabajé y luego escuché música.',
        'Mañana voy a estudiar quince palabras.',
      ],
      usedAi: false,
    },
  };

  return scenarioFallbacks[scenarioId] ?? scenarioFallbacks.freies_gespraech;
}

export async function generateChatReply(
  scenarioId: string,
  history: ChatMessage[],
  userText: string,
  geminiApiKey: string
): Promise<ChatReplyResult> {
  const apiKey = geminiApiKey.trim();
  const offlineFallback = generateOfflineReply(
    scenarioId,
    userText,
    history.length
  );

  if (!apiKey) {
    return offlineFallback;
  }

  try {
    const scenario = FREE_CHAT_SCENARIOS.find((s) => s.id === scenarioId);
    const recentHistory = history
      .slice(-6)
      .map((m) => `${m.sender === 'tutor' ? 'Tutor' : 'Alumno'}: ${m.textEs}`)
      .join('\n');

    const prompt = `Du bist ein freundlicher Spanisch-Tutor aus Madrid (Castellano, A1–A2 Niveau).
Szenario: ${scenario?.title ?? 'Freies Gespräch'} (${scenario?.settingDe ?? ''}).
Bisheriger Verlauf:
${recentHistory}
Neuer Satz des Lernenden: "${userText}"

Antworte ausschließlich als gültiges JSON mit genau diesen 4 Feldern:
{
  "replyEs": "Natürliche Antwort auf Europäischem Spanisch (1–2 kurze Sätze auf A1/A2-Niveau, ggf. mit Rückfrage)",
  "replyDe": "Deutsche Übersetzung von replyEs",
  "coachingTipDe": "Falls im Satz des Lernenden ein Grammatik-/Wortfehler steckt, 1 kurzer freundlicher Tipp auf Deutsch; sonst null",
  "suggestionChips": ["2 kurze mögliche spanische Antwortideen für den Lernenden"]
}`;

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.6,
          },
        }),
      }
    );

    if (!res.ok) {
      return offlineFallback;
    }

    const json = await res.json();
    const rawText: string | undefined =
      json?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      return offlineFallback;
    }

    const parsed = JSON.parse(rawText);
    if (typeof parsed?.replyEs !== 'string' || !parsed.replyEs.trim()) {
      return offlineFallback;
    }

    return {
      replyEs: parsed.replyEs.trim(),
      replyDe:
        typeof parsed.replyDe === 'string' && parsed.replyDe.trim()
          ? parsed.replyDe.trim()
          : '',
      coachingTipDe:
        typeof parsed.coachingTipDe === 'string' && parsed.coachingTipDe.trim()
          ? parsed.coachingTipDe.trim()
          : offlineFallback.coachingTipDe,
      suggestionChips: Array.isArray(parsed.suggestionChips)
        ? parsed.suggestionChips
            .filter((s: unknown): s is string => typeof s === 'string')
            .slice(0, 3)
        : offlineFallback.suggestionChips,
      usedAi: true,
    };
  } catch {
    return offlineFallback;
  }
}

export interface TurnValidationResult {
  isValid: boolean;
  correctionDe?: string;
  correctedSentenceEs?: string;
}

const GERMAN_WORDS = new Set([
  'ich',
  'möchte',
  'mochte',
  'bin',
  'habe',
  'nicht',
  'danke',
  'bitte',
  'guten',
  'heiße',
  'heisse',
  'wohne',
  'einen',
  'eine',
  'und',
  'oder',
  'wie',
  'geht',
  'kann',
  'spreche',
  'kaffee',
  'wasser',
  'hallo',
]);

const FEMININE_NOUNS = [
  'camisa',
  'casa',
  'mesa',
  'reserva',
  'habitación',
  'habitacion',
  'maleta',
  'playa',
  'fruta',
  'cuenta',
  'tienda',
  'chaqueta',
  'silla',
  'cama',
  'ventana',
  'puerta',
  'ciudad',
  'calle',
  'plaza',
  'estación',
  'estacion',
  'farmacia',
  'cabeza',
  'mano',
];

const MASCULINE_NOUNS = [
  'café',
  'cafe',
  'zumo',
  'pan',
  'libro',
  'coche',
  'hotel',
  'billete',
  'pasaporte',
  'baño',
  'bano',
  'ordenador',
  'vuelo',
  'restaurante',
  'supermercado',
  'tren',
  'autobús',
  'autobus',
  'médico',
  'medico',
  'proyecto',
  'sueño',
  'sueno',
];

function preserveCapReplace(
  source: string,
  pattern: RegExp,
  replacement: string | ((...args: string[]) => string)
): string {
  return source.replace(pattern, replacement as any);
}

/**
 * Strictly validates a learner's Spanish turn and produces a corrected sentence
 * when a common German-to-Spanish or A1/A2 grammar mistake is detected.
 */
export function validateUserSpanishTurn(userEs: string): TurnValidationResult {
  const trimmed = userEs.trim();
  const norm = normalizeSpanish(trimmed, false);
  if (!norm || norm.length < 2) {
    return {
      isValid: false,
      correctionDe: 'Bitte sprich oder schreibe einen kurzen spanischen Satz.',
      correctedSentenceEs: 'Hola, ¿qué tal?',
    };
  }

  // Check if user accidentally dictated in German
  const words = norm.split(' ').filter(Boolean);
  const germanHits = words.filter((w) => GERMAN_WORDS.has(w));
  if (
    germanHits.length >= 2 ||
    (words.length <= 3 && germanHits.some((w) => w !== 'hallo'))
  ) {
    return {
      isValid: false,
      correctionDe:
        'Das klingt nach Deutsch — bitte antworte auf Spanisch! (Tipp: Stelle beim Diktieren deine iPhone-Tastatur auf Spanisch.)',
      correctedSentenceEs: 'Quiero un café, por favor.',
    };
  }

  // 1. Alter mit ser/estar statt tener
  if (
    /\b(soy|eres|es|estoy)\s+(\d+|veinte|diez|treinta|quince)\s+anos?\b/.test(
      norm
    )
  ) {
    const fixed = preserveCapReplace(
      trimmed,
      /\b(soy|eres|es|estoy)\s+(\d+|veinte|diez|treinta|quince)\s+a[nñ]os?\b/i,
      (_m, _v, num) => `tengo ${num} años`
    );
    return {
      isValid: false,
      correctionDe:
        'Für das Alter nutzt man im Spanischen „tener“ (Tengo … años), nicht „ser/estar“.',
      correctedSentenceEs:
        fixed.charAt(0).toUpperCase() + fixed.slice(1),
    };
  }

  // 2. Ort mit ser statt estar
  if (
    /\b(es|son)\s+en\s+(el|la|los|las|mi|tu|madrid|espana|alemania|casa)\b/.test(
      norm
    )
  ) {
    const fixed = trimmed
      .replace(/\bes\s+en\b/gi, 'está en')
      .replace(/\bson\s+en\b/gi, 'están en');
    return {
      isValid: false,
      correctionDe:
        'Für Orte („wo ist etwas?“) nutzt man immer „estar“ (está / están en …), nicht „ser“.',
      correctedSentenceEs: fixed,
    };
  }

  // 3. Verschmelzungen a el -> al, de el -> del
  if (/\ba el\b/.test(norm)) {
    return {
      isValid: false,
      correctionDe:
        'Denk an die Verschmelzung: „a + el“ wird im Spanischen immer zu „al“.',
      correctedSentenceEs: trimmed.replace(/\ba el\b/gi, 'al'),
    };
  }
  if (/\bde el\b/.test(norm)) {
    return {
      isValid: false,
      correctionDe:
        'Denk an die Verschmelzung: „de + el“ wird im Spanischen immer zu „del“.',
      correctedSentenceEs: trimmed.replace(/\bde el\b/gi, 'del'),
    };
  }

  // 4. agua frío -> agua fría
  if (/\bagua\s+frio\b/.test(norm)) {
    return {
      isValid: false,
      correctionDe:
        '„agua“ ist weiblich — deshalb sagt man „agua fría“ (mit -a am Ende).',
      correctedSentenceEs: trimmed.replace(/agua\s+fr[ií]o/gi, 'agua fría'),
    };
  }

  // 5. me gusta + Plural -> me gustan
  if (/\bme gusta (los|las|mis|tus|unos|unas)\b/.test(norm)) {
    return {
      isValid: false,
      correctionDe:
        'Vor Plural-Wörtern wird „me gusta“ zu „me gustan“.',
      correctedSentenceEs: trimmed.replace(/\bme gusta\b/gi, 'me gustan'),
    };
  }

  // 6. me duele + Plural -> me duelen
  if (/\bme duele (los|las|mis|tus)\b/.test(norm)) {
    return {
      isValid: false,
      correctionDe:
        'Bei mehreren Körperteilen (Plural) heißt es „me duelen“ statt „me duele“.',
      correctedSentenceEs: trimmed.replace(/\bme duele\b/gi, 'me duelen'),
    };
  }

  // 7. más bueno / más malo -> mejor / peor
  if (/\bmas bueno\b/.test(norm)) {
    return {
      isValid: false,
      correctionDe: 'Statt „más bueno“ sagt man auf Spanisch immer „mejor“.',
      correctedSentenceEs: trimmed.replace(/m[aá]s bueno/gi, 'mejor'),
    };
  }
  if (/\bmas malo\b/.test(norm)) {
    return {
      isValid: false,
      correctionDe: 'Statt „más malo“ sagt man auf Spanisch immer „peor“.',
      correctedSentenceEs: trimmed.replace(/m[aá]s malo/gi, 'peor'),
    };
  }

  // 8. Falscher Artikel un/una bei A1/A2-Nomen
  const femRegex = new RegExp(
    `\\b(un|el)\\s+(${FEMININE_NOUNS.join('|')})\\b`,
    'i'
  );
  const femMatch = trimmed.match(femRegex);
  if (femMatch) {
    const wrongArt = femMatch[1].toLowerCase();
    const rightArt = wrongArt === 'un' ? 'una' : 'la';
    const fixed = trimmed.replace(
      femRegex,
      `${femMatch[1][0] === femMatch[1][0].toUpperCase() ? rightArt[0].toUpperCase() + rightArt.slice(1) : rightArt} $2`
    );
    return {
      isValid: false,
      correctionDe: `„${femMatch[2]}“ ist im Spanischen weiblich — nutze „${rightArt} ${femMatch[2]}“.`,
      correctedSentenceEs: fixed,
    };
  }

  const mascRegex = new RegExp(
    `\\b(una|la)\\s+(${MASCULINE_NOUNS.join('|')})\\b`,
    'i'
  );
  const mascMatch = trimmed.match(mascRegex);
  if (mascMatch) {
    const wrongArt = mascMatch[1].toLowerCase();
    const rightArt = wrongArt === 'una' ? 'un' : 'el';
    const fixed = trimmed.replace(
      mascRegex,
      `${mascMatch[1][0] === mascMatch[1][0].toUpperCase() ? rightArt[0].toUpperCase() + rightArt.slice(1) : rightArt} $2`
    );
    return {
      isValid: false,
      correctionDe: `„${mascMatch[2]}“ ist im Spanischen männlich — nutze „${rightArt} ${mascMatch[2]}“.`,
      correctedSentenceEs: fixed,
    };
  }

  // 9. Falsche unregelmäßige Partizipien
  const participleMap: Array<[RegExp, string, string]> = [
    [/\bhacido\b/gi, 'hecho', 'hacer'],
    [/\bescribido\b/gi, 'escrito', 'escribir'],
    [/\bvolvido\b/gi, 'vuelto', 'volver'],
    [/\bvido\b/gi, 'visto', 'ver'],
  ];
  for (const [pat, right, inf] of participleMap) {
    if (pat.test(trimmed)) {
      return {
        isValid: false,
        correctionDe: `Unregelmäßiges Partizip von „${inf}“: es heißt „${right}“.`,
        correctedSentenceEs: trimmed.replace(pat, right),
      };
    }
  }

  // 10. Subjekt-Verb-Fehler mit "yo"
  const yoVerbMap: Array<[RegExp, string, string]> = [
    [/\byo\s+(eres|es)\b/gi, 'yo soy', 'ich bin = (yo) soy'],
    [/\byo\s+tienes\b/gi, 'yo tengo', 'ich habe = (yo) tengo'],
    [/\byo\s+hablas\b/gi, 'yo hablo', 'ich spreche = (yo) hablo'],
    [/\byo\s+comes\b/gi, 'yo como', 'ich esse = (yo) como'],
    [/\byo\s+vives\b/gi, 'yo vivo', 'ich wohne = (yo) vivo'],
    [/\byo\s+vas\b/gi, 'yo voy', 'ich gehe = (yo) voy'],
  ];
  for (const [pat, right, hint] of yoVerbMap) {
    if (pat.test(trimmed)) {
      return {
        isValid: false,
        correctionDe: `Verbendung passt nicht zu „yo“ (${hint}).`,
        correctedSentenceEs: trimmed.replace(pat, right),
      };
    }
  }

  return { isValid: true };
}

export interface FreeChatTurnEvaluation {
  userTranscriptEs: string;
  accepted: boolean;
  correctionDe?: string | null;
  correctedSentenceEs?: string | null;
  replyEs?: string;
  replyDe?: string;
  suggestionChips: string[];
  usedAi: boolean;
}

/**
 * Evaluates a user's spoken or written turn in FreeChatScreen.
 * Supports direct audio (via Gemini when key is configured) + strict offline Spanish validation
 * requiring the learner to repeat corrected sentences before the conversation continues.
 */
export async function evaluateFreeChatTurn(
  scenarioId: string,
  history: ChatMessage[],
  payload: { text?: string; audioBase64?: string; audioMimeType?: string },
  geminiApiKey: string,
  pendingCorrection?: { correctedSentenceEs: string; correctionDe: string } | null
): Promise<FreeChatTurnEvaluation> {
  const apiKey = geminiApiKey.trim();
  const rawText = (payload.text ?? '').trim();

  if (apiKey && (rawText || payload.audioBase64)) {
    try {
      const scenario = FREE_CHAT_SCENARIOS.find((s) => s.id === scenarioId);
      const recentHistory = history
        .slice(-6)
        .map((m) => `${m.sender === 'tutor' ? 'Tutor' : 'Alumno'}: ${m.textEs}`)
        .join('\n');

      const retryContext = pendingCorrection
        ? `WICHTIG: Der Lernende musste gerade diesen korrigierten Satz wiederholen: "${pendingCorrection.correctedSentenceEs}". Wenn die neue Eingabe ihn sinngemäß und grammatikalisch richtig ausspricht, setze "accepted": true.`
        : '';

      const prompt = `Du bist ein freundlicher Spanisch-Tutor aus Madrid (Castellano, A1–A2 Niveau).
Szenario: ${scenario?.title ?? 'Freies Gespräch'} (${scenario?.settingDe ?? ''}).
Bisheriger Verlauf:
${recentHistory}
${rawText ? `Eingabe des Lernenden: "${rawText}"` : 'Der Lernende hat eine Sprachnachricht auf Spanisch aufgenommen (siehe Audio-Anhang). Transkribiere zuerst exakt, was gesagt wurde.'}
${retryContext}

Prüfe streng:
1. Ist der Satz verständliches, korrektes Spanisch (keine deutschen Sätze, keine groben Grammatikfehler wie falscher Artikel, falsches Verb, ser statt estar bei Ort/Alter)?
2. Wenn ein Fehler vorliegt: setze "accepted": false, erkläre den Fehler in 1 kurzen Satz auf Deutsch ("correctionDe"), gib die korrigierte spanische Version ("correctedSentenceEs") und lasse "replyEs" leer — der Lernende muss es zuerst richtig wiederholen!
3. Wenn der Satz passt: setze "accepted": true und antworte natürlich auf Castellano.

Antworte ausschließlich als gültiges JSON:
{
  "userTranscriptEs": "Exakt das, was der Lernende auf Spanisch gesagt/geschrieben hat",
  "accepted": true,
  "correctionDe": null,
  "correctedSentenceEs": null,
  "replyEs": "Antwort auf Castellano (1-2 Sätze, wenn accepted=true)",
  "replyDe": "Deutsche Übersetzung von replyEs",
  "suggestionChips": ["2 kurze mögliche spanische Antwortideen"]
}`;

      const parts: Array<Record<string, unknown>> = [{ text: prompt }];
      if (payload.audioBase64) {
        parts.push({
          inline_data: {
            mime_type: payload.audioMimeType || 'audio/mp4',
            data: payload.audioBase64,
          },
        });
      }

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts }],
            generationConfig: {
              responseMimeType: 'application/json',
              temperature: 0.4,
            },
          }),
        }
      );

      if (res.ok) {
        const json = await res.json();
        const textOut: string | undefined =
          json?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (textOut) {
          const parsed = JSON.parse(textOut);
          const transcript =
            typeof parsed?.userTranscriptEs === 'string' &&
            parsed.userTranscriptEs.trim()
              ? parsed.userTranscriptEs.trim()
              : rawText;

          if (parsed?.accepted === false) {
            return {
              userTranscriptEs: transcript || '(Audio)',
              accepted: false,
              correctionDe:
                typeof parsed.correctionDe === 'string'
                  ? parsed.correctionDe
                  : 'Bitte formuliere diesen Satz noch einmal richtig auf Spanisch.',
              correctedSentenceEs:
                typeof parsed.correctedSentenceEs === 'string'
                  ? parsed.correctedSentenceEs
                  : pendingCorrection?.correctedSentenceEs ?? 'Quiero un café, por favor.',
              suggestionChips: Array.isArray(parsed.suggestionChips)
                ? parsed.suggestionChips.filter((s: unknown): s is string => typeof s === 'string').slice(0, 2)
                : [],
              usedAi: true,
            };
          }

          if (typeof parsed?.replyEs === 'string' && parsed.replyEs.trim()) {
            return {
              userTranscriptEs: transcript,
              accepted: true,
              correctionDe: null,
              correctedSentenceEs: null,
              replyEs: parsed.replyEs.trim(),
              replyDe:
                typeof parsed.replyDe === 'string' ? parsed.replyDe.trim() : '',
              suggestionChips: Array.isArray(parsed.suggestionChips)
                ? parsed.suggestionChips.filter((s: unknown): s is string => typeof s === 'string').slice(0, 3)
                : [],
              usedAi: true,
            };
          }
        }
      }
    } catch {
      // Fall through to offline engine if text is available
    }
  }

  // Offline evaluation
  if (!rawText) {
    return {
      userTranscriptEs: '',
      accepted: false,
      correctionDe:
        'Deine Sprache konnte nicht direkt in Text umgewandelt werden. Nutze unten 🎙️ auf der iPhone-Tastatur oder hinterlege im Profil deinen Gemini-Key für direktes Audio-Verstehen.',
      correctedSentenceEs:
        pendingCorrection?.correctedSentenceEs ?? 'Quiero un café, por favor.',
      suggestionChips: [],
      usedAi: false,
    };
  }

  const validation = validateUserSpanishTurn(rawText);
  if (pendingCorrection) {
    const repeatedMatch = evaluatePronunciation(
      rawText,
      pendingCorrection.correctedSentenceEs
    );
    if (!validation.isValid || !repeatedMatch.passed) {
      return {
        userTranscriptEs: rawText,
        accepted: false,
        correctionDe: validation.isValid
          ? 'Bitte wiederhole den korrigierten Satz noch einmal genau:'
          : validation.correctionDe ?? pendingCorrection.correctionDe,
        correctedSentenceEs:
          validation.correctedSentenceEs ?? pendingCorrection.correctedSentenceEs,
        suggestionChips: [pendingCorrection.correctedSentenceEs],
        usedAi: false,
      };
    }
  } else if (!validation.isValid) {
    return {
      userTranscriptEs: rawText,
      accepted: false,
      correctionDe: validation.correctionDe,
      correctedSentenceEs: validation.correctedSentenceEs,
      suggestionChips: validation.correctedSentenceEs
        ? [validation.correctedSentenceEs]
        : [],
      usedAi: false,
    };
  }

  const reply = generateOfflineReply(scenarioId, rawText, history.length);
  return {
    userTranscriptEs: rawText,
    accepted: true,
    correctionDe: null,
    correctedSentenceEs: null,
    replyEs: reply.replyEs,
    replyDe: reply.replyDe,
    suggestionChips: reply.suggestionChips,
    usedAi: false,
  };
}
