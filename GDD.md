# Game Design Document (GDD): Spanisch-Lern-App für iOS

**Projektname:** ¡Vamos! – Spanisch lernen im Kontext  
**Plattform:** iOS (iPhone / iPad) – **React Native + Expo (TypeScript) als installierbare iOS-PWA (GitHub Pages Auto-Deploy)**  
**Ausgangssprache → Zielsprache:** Deutsch → **Europäisches Spanisch (Spanien / Castellano, inkl. *vosotros*)**  
**Sprachniveaus:** GER **A1** (10 Level) & **A2** (5 Level) + Gesamtprüfungen  
**Speicherung & Audio:** Lokal/offline auf dem iPhone, vorab generierte `es-ES`-MP3s (`public/audio/`), Mikrofon-Aufnahme + Live-Pegel & Selbst-Vergleich sowie 15-Minuten-Audio/Sprech-Pausenmodus  
**Dokument-Status:** v2.0 (Phase 1, 2 & 3 umgesetzt)

---

## 1. Projektübersicht & Vision

Die App ist eine gamifizierte iOS-Sprachlern-App für deutschsprachige Lernende, angelehnt an das Motivations- und Fortschrittsprinzip von Duolingo (klarer Lernpfad, tägliche Streaks, direkte Rückmeldung, XP & Badges), jedoch mit drei bewussten Schwerpunkten:

1. **Verstehen statt reines Auswendiglernen:** Jede neue Vokabel wird direkt im Satzzusammenhang, mit kurzem alltagstauglichem Grammatik-Hinweis und interaktiven Satzübungen vermittelt – nicht als isolierte Karteikarte.
2. **Aktiv sprechen & unterhalten:** Integrierte Mikrofon-Übungen für die Aussprache und kurze Alltagsunterhaltungen trainieren von Anfang an das aktive Sprechen auf Europäischem Spanisch.
3. **Echte Beherrschung durch strenges Mastery-Gate:** Niemand wird durch ein Level „durchgewinkt“. Das nächste Level schaltet sich erst frei, wenn **100 % des aktuellen Levels** abgeschlossen und die **Abschlussprüfung mit > 80 %** bestanden wurde.

### Zielgruppe
- Deutschsprachige Einsteiger (Sprachlevel A1) auf iOS, die täglich in überschaubaren Einheiten (5–15 neue Wörter/Tag) nachhaltig Europäisches Spanisch lernen, verstehen und aktiv sprechen möchten.

---

## 2. Kern-Lernschleife (Core Loop) & Tagesziel

### 2.1 Wählbares Tagesziel (5 / 10 / 15 neue Vokabeln)
Direkt beim Onboarding und jederzeit in den Einstellungen wählt der Nutzer sein tägliches Lernpensum:
- **Entspannt:** 5 neue Vokabeln pro Tag (~5 Min.)
- **Regelmäßig (Empfohlen):** 10 neue Vokabeln pro Tag (~10 Min.)
- **Intensiv:** 15 neue Vokabeln pro Tag (~15–20 Min.)

> **Verhalten bei Tagesziel-Erreichung:** Nach Erreichen der gewählten 5, 10 oder 15 neuen Vokabeln ist das Tagesziel erfüllt und der tägliche Streak wird gezählt. Optional kann der Nutzer freiwillig weiterlernen oder Wiederholungen absolvieren. `[Offen: Soll man nach Erreichen des Tagesziels unbegrenzt neue Vokabeln vorziehen dürfen oder pro Tag auf ein Maximum begrenzt sein?]`

### 2.2 Dreistufiger Lernfluss pro Vokabel & Lektion

Jede Lektion bündelt z. B. 5 neue Vokabeln (sodass 5/10/15 Wörter pro Tag genau 1, 2 oder 3 Lektionen entsprechen) und durchläuft drei Phasen:

```
[1. Kontext-Einführung] ──▶ [2. Geführte Satz- & Sprechübungen] ──▶ [3. Spaced Repetition (SRS)]
   Wort + Audio (es-ES) +      Satzbau, Lückentext, Übersetzung,          Gezielte Wiederholung
   Beispielsatz +              Hörverständnis, Aussprache &               an folgenden Tagen
   „Warum ist das so?“-Tipp    Unterhaltung per Mikrofon                  für Langzeitgedächtnis
```

1. **Kontext-Einführung:** Neues Wort wird *immer* mit einem kurzen, natürlichen Beispielsatz (DE + ES), Artikel/Wortart und Sprachausgabe (`es-ES`) präsentiert. Bei Bedarf erscheint ein 1-Satz-Hinweis (z. B. *„un/una passt sich dem Geschlecht an“*).
2. **Geführte Satz- & Sprechübungen:** Direkt nach der Einführung wird das Wort in wechselnden Sätzen angewendet (Satzbau, Lückentext, Übersetzung, Hörverstehen, Nachsprechen per Mikrofon und Alltagsdialoge).
3. **Wiederholung (Spaced Repetition / SRS):** Bereits gelernte Vokabeln tauchen in kurzen Wiederholungsrunden (z. B. nach 1, 3, 7, 14 Tagen – häufiger bei Fehlern) wieder im Satz- und Sprechkontext auf, damit nichts vergessen wird.

---

## 3. Level-System & Strenge Progressionsregeln

### 3.1 Struktur innerhalb von A1
Das Sprachniveau **A1** wird in **10 aufeinander aufbauende thematische Level** unterteilt (jeweils ca. 40–50 Vokabeln plus Satzmuster, insgesamt ~450 Vokabeln für solides A1-Niveau). Jedes Level besteht aus:
- **8–10 Lektionen** (je 5 neue Vokabeln + zugehörige Satz- und Sprechübungen)
- **1 Alltags-Unterhaltung (Dialog-Szenario)** passend zum Level-Thema
- **1 Abschlussprüfung (Level-Test)** am Ende des Levels

### 3.2 Das doppelte Mastery-Gate (Aufstiegsbedingung)
Ein Nutzer darf Level $N+1$ **erst dann** betreten, wenn **beide** Bedingungen erfüllt sind:

1. **100 % Abschluss von Level $N$:** Alle Lektionen, Vokabeln und Dialoge des aktuellen Levels müssen vollständig absolviert sein (Fortschritt = 100 %).
2. **Abschlussprüfung bestanden mit > 80 %:** Strikt mehr als 80 % richtige Antworten (bei z. B. 20 Prüfungsfragen müssen mindestens **17 von 20 = 85 %** bzw. rechnerisch > 80 % erreicht werden; exakt 80 % reicht *nicht* aus).

### 3.3 Regeln der Abschlussprüfung
- **Prüfungsformat:** Gemischte Satz-, Hör- und Verständnisaufgaben (Satzbau, Lückentext, Übersetzung DE↔ES im Kontext, Hörverständnis-Sätze sowie optionale Sprechaufgabe) aus dem gesamten Wortschatz und der Grammatik von Level $N$ (plus gezielt eingestreute Grundlagen aus früheren Leveln).
- **Keine Hilfestellungen:** Im Prüfungsmodus gibt es keine Wort-Tipps, keine Grammatik-Spickzettel und kein unmittelbares „Lösung vorblättern“.
- **Bei Nichtbestehen ($\le 80\%$):**
  1. Level $N+1$ bleibt gesperrt.
  2. Die App wertet die verfehlten Aufgaben aus (`failedExerciseIds`) und startet eine verpflichtende **Fehler-Übungsrunde**, in der genau diese Schwachstellen mit Erklärungen wiederholt werden.
  3. Direkt nach Abschluss dieser Fehler-Übungsrunde ist **sofort ein neuer Prüfungsversuch** möglich (keine künstliche Wartezeit).

---

## 4. A1-Lehrplan (Curriculum-Entwurf – Europäisches Spanisch)

Alle Vokabeln, Beispielsätze und Konjugationen folgen durchgehend dem **Europäischen Spanisch (Castellano)** – inklusive *vosotros/vosotras* (z. B. *vosotros habláis*) sowie spanischer Alltagsvokabeln (z. B. *zumo*, *ordenador*, *coche*, *patatas*).

| Level | Thema | Vokabel-Schwerpunkte (ca. 40–50 Wörter) | Satz-, Grammatik- & Sprechkonzepte |
| :--- | :--- | :--- | :--- |
| **A1 – L1** | Begrüßung & Vorstellung | Hallo, Tschüss, Danke, Bitte, Ja/Nein, Name, wie/wer | *llamarse* (*Me llamo…*), *ser* (*Soy…*), Fragezeichen `¿…?`, erste Aussprache-Basics |
| **A1 – L2** | Zahlen, Alter & Herkunft | Zahlen 0–100, Länder, Sprachen, Jahre, wohnen | *tener* für Alter (*Tengo 25 años*), *vivir en*, *hablar* (inkl. *vosotros*) |
| **A1 – L3** | Familie, Menschen & Artikel | Mutter, Vater, Bruder, Freund, Mann/Frau, Berufe | Bestimmte/unbestimmte Artikel (*el/la, un/una*), Pluralbildung |
| **A1 – L4** | Essen, Trinken & Café | Wasser, Kaffee, Saft (*zumo*), Brot, bestellen, bezahlen, Rechnung | *querer* (*Quiero un café*), *por favor*, *hay* (es gibt), Café-Dialog |
| **A1 – L5** | Alltag, Wochentage & Uhrzeit | Wochentage, heute/morgen, Uhrzeit, aufstehen, arbeiten | Regelmäßige Verben auf `-ar, -er, -ir` im Präsens (inkl. `-áis/-éis/-ís`), Zeitangaben |
| **A1 – L6** | Zuhause & Wohnen | Zimmer, Küche, Tisch, Bett, groß/klein, hier/dort | *estar* für Orte (*El libro está en la mesa*), *ser* vs. *estar* (Basis) |
| **A1 – L7** | Stadt, Orte & Wege | Bahnhof, Straße, Supermarkt, links/rechts, gehen | *ir a* (*Voy al supermercado*), Richtungsangaben, Imperativ-Basics (*vosotros/tú*) |
| **A1 – L8** | Einkaufen, Farben & Kleidung | Hemd, Schuhe, Farben, Preis, teuer/günstig, kaufen | Adjektiv-Angleichung (*camisa blanca*), *¿Cuánto cuesta?*, Einkaufs-Dialog |
| **A1 – L9** | Freizeit, Hobbys & Wetter | Musik, Sport, lesen, reisen, Sonne, Regen, kalt/warm | *gustar* (*Me gusta leer* / *Me gustan…*), Wetter mit *hacer* |
| **A1 – L10** | Körper, Gesundheit & Gefühle | Kopf, Bauch, müde, glücklich, krank, Arzt, helfen | *doler* (*Me duele la cabeza*), *estar + Adjektiv* (Zustände), Wiederholung A1 |

> **Meilenstein nach Level 10:** Eine abschließende **A1-Gesamtprüfung** über alle 10 Level (ebenfalls > 80 %) schaltet das nächste Sprachniveau **A2** frei.

---

## 5. Übungstypen für echtes Satzverständnis & Sprechen

Damit Vokabeln nicht isoliert auswendig gelernt, sondern aktiv verstanden und gesprochen werden, kombiniert die App acht Übungsformate:

1. **Kontext-Lernkarte (Einführung):** Neues Wort farblich markiert in einem natürlichen Satz, inkl. Audio-Button (`es-ES`), wörtlicher + sinngemäßer Übersetzung und kurzem Satzbau-Hinweis.
2. **Satzbau-Puzzle (Word Bank):** Deutsche Vorgabe → Spanischen Satz aus Wort-Kacheln zusammensetzen (inkl. 2–3 gezielter Ablenker-Wörter wie falscher Artikel oder falsche Verbform).
3. **Lückentext mit Satz-Logik:** Ein ganzer spanischer Satz mit einer Lücke, z. B. *„María ___ (vivir) en Madrid.“* oder *„___ café está caliente.“* – trainiert Vokabel + Grammatik zugleich.
4. **Übersetzung im Kontext (DE ↔ ES):** Kurze Alltagssätze aktiv übersetzen (anfangs per Wort-Auswahl, später per Tastatureingabe mit Akzent-Leiste `á, é, í, ó, ú, ñ, ¿, ¡`).
5. **Hörverständnis-Satz:** Spanischer Satz wird vorgespielt (normal & langsam) → Nutzer wählt die passende Bedeutung oder baut den gehörten Satz nach.
6. **Aussprache-Training (Mikrofon / On-Device Speech-to-Text):** Nutzer hört ein Wort oder einen ganzen Satz (`es-ES` TTS) und spricht ihn per Mikrofon nach. Eine lokale Spracherkennung prüft das Gesprochene und zeigt direktes Wort-für-Wort-Feedback (erkannte vs. abweichende Wörter, Genauigkeit in %).
7. **Interaktive Unterhaltung (Alltagsdialoge per Mikrofon):** Realistische Mini-Szenarien in 3–5 Zügen (z. B. im Café in Madrid, sich vorstellen, nach dem Weg fragen). Die App spricht ihre Rolle per TTS vor, der Nutzer antwortet **gesprochen per Mikrofon** anhand vorgegebener Ziel-Intentionen oder Antwort-Optionen (inkl. Text-Fallback, falls gerade nicht gesprochen werden kann). Standardmäßig laufen diese Szenarien als **geführte Offline-Dialoge** komplett ohne Internet auf dem iPhone. `[Offen: Optional in Phase 3 um freie KI-Gespräche (online) erweitern?]`
8. **Sofortiges „Warum?“-Feedback:** Bei jedem Fehler (und auf Wunsch bei jeder Aufgabe) erklärt ein 1–2-zeiliges Pop-up den Grund (z. B. *„Für Orte benutzt man im Spanischen `estar`, nicht `ser`“*).

---

## 6. Gamification & Motivation

### Fest gesetzte Elemente
- **Strenger täglicher Streak:** Zählt aufeinanderfolgende Tage, an denen das gewählte **volle Tagesziel (5, 10 oder 15 neue Vokabeln)** erreicht wurde – prominent im Header sichtbar (inkl. Wochenübersicht Mo–So).
- **Tagesziel-Ring:** Zeigt live z. B. `7 / 10 neuen Vokabeln heute gelernt`.
- **Visueller Lernpfad:** Vertikale Karte mit Level-Sektionen, Lektions- und Dialog-Knoten, Fortschritt in % (`0–100 %`), Schloss-Symbol für gesperrte Level und goldenem Prüfungs-Knoten am Level-Ende.
- **XP-Punkte & direktes Feedback:** XP pro Lektion, Aussprache-Check, Dialog und Prüfung; Combo-Feedback bei mehreren richtigen Antworten in Folge.
- **Erfolge / Badges:** Meilenstein-Abzeichen für Lernfortschritt, konstante Streaks, bestandene Level-Prüfungen (> 80 %) sowie **Aussprache- und Dialog-Badges** (z. B. *„Erste Bestellung im Café“*, *„10 Sätze fehlerfrei ausgesprochen“*).

### Bewusst nicht enthalten
Um den Fokus auf nachhaltiges, frustfreies Lernen und echte Beherrschung zu legen, verzichtet die App bewusst auf:
- **Kein Herzen-/Leben-System:** Fehler führen zu Erklärungen (und bei Prüfungen zur Fehler-Übungsrunde), nicht zu künstlichen Lernpausen.
- **Kein Streak-Freeze:** Der Streak spiegelt echte tägliche Konsequenz wider.
- **Kein Online-Ligen-/Bestenlisten-Zwang & kein Maskottchen-Zwang:** Reine Einzel-Lern-App ohne Account-Pflicht.

---

## 7. App-Struktur & Screens (UI/UX-Flow)

```
┌──────────────────┐
│   Onboarding     │  Sprachziel (A1 – Castellano), Tagesziel wählen (5 / 10 / 15),
│  (Erster Start)  │  Mikrofon-Hinweis & Start in Level 1
└────────┬─────────┘
         ▼
┌──────────────────────────────────────────────────────────┐
│                  Tab-Bar (Hauptnavigation)               │
├──────────────┬──────────────┬──────────────┬─────────────┤
│  Lernpfad    │  Sprechen &  │  Vokabelbuch │   Profil    │
│   (Home)     │  Wiederholen │  & Grammatik │ & Einstell. │
└──────────────┴──────────────┴──────────────┴─────────────┘
```

1. **Onboarding:** Willkommen → Wahl des Tagesziels (**5 / 10 / 15 Vokabeln/Tag**) → kurzer Überblick zum Mastery-Prinzip (100 % + > 80 %) → Start in Level 1.
2. **Home / Lernpfad:**
   - Oben: Streak-Flamme, Tagesziel-Fortschritt (`X/10`), XP, aktuelles Level (`A1 · Level 1 – 60 %`).
   - Mitte: Scrollbarer Lernpfad mit Lektions-Knoten, Dialog-Knoten und am Ende der **Abschlussprüfung** (gesperrt bis 100 % erledigt). Nachfolgende Level zeigen ein **Schloss-Symbol** inkl. Hinweis (*„Schließe Level 1 zu 100 % ab und bestehe die Prüfung mit > 80 %“*).
3. **Lektions-, Sprech- & Prüfungs-Screen:** Fokus-Modus ohne Tab-Bar, Fortschrittsbalken oben, große gut lesbare Satzkarten, Audio-Button (`es-ES`), **Mikrofon-Aufnahme-Button mit Live-Feedback** bei Sprech-/Dialogübungen, Akzent-Sonderzeichenleiste, unten „Prüfen“ + Erklärungs-Banner. Nach nicht bestandener Prüfung ($\le 80\%$) folgt automatisch der **Fehler-Übungs-Modus** vor dem nächsten Prüfungsversuch.
4. **Sprechen & Wiederholen (SRS + Dialoge):** Fällige SRS-Wiederholungen im Satzkontext, gezieltes Aussprache-Training und alle bereits freigeschalteten Alltags-Unterhaltungen zum erneuten Üben.
5. **Vokabel- & Satzbuch:** Durchsuchbare Liste aller bereits gelernten Vokabeln inkl. Beispielsatz, `es-ES` Audio und kurzem Grammatik-Spickzettel pro Level.
6. **Profil & Einstellungen:** Tagesziel jederzeit zwischen **5 / 10 / 15** umschalten, Streak-Statistik, erhaltene Badges, gelernte Wörter gesamt, Audio-/Mikrofon-Einstellungen (z. B. Mikrofon temporär pausieren für unterwegs).

---

## 8. Technische Architektur (iOS mit React Native + Expo)

### 8.1 Tech-Stack (Entwicklung unter Windows → iOS)
- **Framework:** **React Native + Expo** mit **TypeScript** (ermöglicht vollständige Entwicklung unter Windows; iOS-Builds laufen über **Expo EAS Build** in der Cloud ohne lokalen Mac).
- **Navigation:** Expo Router / React Navigation (Bottom Tabs + modaler Fokus-Stack für Lektionen/Prüfungen).
- **Lokale Datenspeicherung (100 % Offline):**
  - Strukturierte App-Daten & Fortschritt lokal auf dem iPhone via **`expo-sqlite`** (ideal für SRS-Abfragen, Vokabelsuche und Prüfungsauswertung) ergänzt durch `AsyncStorage` für schnelle UI-Einstellungen.
  - Kein Backend, kein Login, alle Lerninhalte (JSON/SQLite-Seed) sind direkt in der App gebündelt.

### 8.2 Audio, Mikrofon & Spracherkennung (iOS)
- **Sprachausgabe (TTS):** **`expo-speech`** mit Locale **`es-ES`** (Europäisches Spanisch, normale und verlangsamte Wiedergabe, läuft komplett offline und direkt in Expo Go).
- **Mikrofon & Spracherkennung (Aussprache & Dialoge):** Natives Modul wie **`expo-speech-recognition`** auf Basis von Apples **`SFSpeechRecognizer`** (`locale: "es-ES"`, optional `requiresOnDeviceRecognition: true` für echte Offline-Erkennung auf iOS).
  - **Wichtiger Entwicklungshinweis:** Da native Mikrofon-/Speech-Recognition-Module über den Funktionsumfang von *Expo Go* hinausgehen, wird für echtes Testen auf dem iPhone ein **Expo Development Build** (einmalig per EAS Cloud gebaut und auf das iPhone installiert) benötigt. Für reine UI-/Satztests in Expo Go bietet die App zusätzlich einen **Text-/Kachel-Fallback**.

### 8.3 Datenmodell-Übersicht (Lokal / SQLite)
- `UserProfile`: `dailyGoal (5 | 10 | 15)`, `currentStreak`, `longestStreak`, `lastGoalCompletedDate`, `totalXp`, `unlockedBadgeIds[]`, `micEnabled`
- `Level`: `id`, `cefr ("A1")`, `order`, `title`, `description`
- `Lesson`: `id`, `levelId`, `order`, `title`, `vocabIds[]`
- `VocabItem`: `id`, `es`, `de`, `article`, `wordType`, `exampleEs`, `exampleDe`, `grammarNote`
- `SentenceExercise`: `id`, `lessonId`, `type ("card" | "word_bank" | "cloze" | "translate" | "listen" | "pronounce")`, `prompt`, `correctAnswer`, `distractors[]`, `explanationDe`
- `DialogueScenario`: `id`, `levelId`, `title`, `settingDe`, `turns[]` (`speaker: "app" | "user"`, `textEs`, `hintDe`, `acceptedVariants[]`)
- `UserVocabProgress`: `vocabId`, `masteryLevel`, `nextReviewDate`, `wrongCount`, `pronunciationAccuracy`
- `UserLessonProgress`: `lessonId`, `completed`, `completedAt`, `xpEarned`
- `ExamAttempt`: `id`, `levelId`, `date`, `scorePercent`, `passed (> 80)`, `failedExerciseIds[]`, `remediationCompleted`

---

## 9. Umgesetzter Projektstand (Phasen 1–3)

- **Phase 1 – MVP (Abgeschlossen):**
  - Expo-TypeScript-Projektsetup, Onboarding mit Tagesziel-Wahl (**5 / 10 / 15**), strenges Mastery-Gate (**100 %** + **Abschlussprüfung > 80 %** inkl. Pflicht-Fehler-Übungsrunde), strenger Tages-Streak, XP & Badges.
- **Phase 2 – Vollständiges A1, iOS-PWA & Audio/Mikrofon-Upgrade (Abgeschlossen):**
  - Alle **10 A1-Level** (150 Vokabeln, 30 Lektionen, 10 Alltagsdialoge, 10 Prüfungen + **A1-Gesamtprüfung**).
  - **Installierbare iOS-PWA** mit Service Worker, Auto-Updates & GitHub-Pages-Deployment.
  - **898 vorab generierte `es-ES`-MP3-Clips** für zuverlässiges iPhone-Audio + **Mikrofon-Aufnahme mit Live-Pegel & Selbst-Vergleich** sowie **15-Minuten-Pause** („Gerade nicht hören / sprechen“) mit automatischen Lese-/Satzbau-Ersatzaufgaben.
- **Phase 3 – A2-Aufbaustufe & Freie Unterhaltung (Abgeschlossen):**
  - **5 komplette A2-Level** (*Pretérito Perfecto*, *Reisen & Hotel*, *Indefinido*, *Vergleiche & Meinungen*, *Zukunft mit ir a* + **A2-Gesamtprüfung**), strikt freigeschaltet nach bestandener A1-Gesamtprüfung (> 80 %).
  - **Freie Spanisch-Unterhaltung (`FreeChatScreen`):** 4 Alltagsszenarien mit sofortigem Grammatik-Coaching — 100 % offline nutzbar oder optional mit eigenem Gemini API-Key im Profil.

---

## 10. Verbleibende kleine offene Punkte

1. **App-Name & Design-Stil:** Bleibt es beim Arbeitstitel *¡Vamos!* und welchem visuellen Stil soll die UI folgen (z. B. modern-verspielt wie Duolingo vs. ruhig/minimalistisch)?
2. **Tagesziel-Obergrenze:** Darf man nach Erreichen des Tagesziels (5/10/15) beliebig viele weitere neue Vokabeln am selben Tag lernen, oder nur noch Wiederholungen/Dialoge machen?
3. **Freie KI-Unterhaltung (optional):** Reichen zunächst die geführten **Offline-Dialoge per Mikrofon**, oder soll für später (Phase 3) eine optionale Online-KI-Konversation eingeplant werden?
