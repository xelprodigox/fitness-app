# Quellen für den Trainingsplan

Stand: 14.12.2026 (Version 2.0: fester Plan „Sommer 2027 – Brust & Arme“)

Ab Version 2.0 hat Keep.Going einen festen Trainingsplan: **„Sommer 2027 – Brust & Arme“** aus deinem
Dokument „Trainingsplan Sommer 2027 – Fokus Brust & Arme“ (Stand 11.12.2026). Abschnitt 0 sagt, worauf seine
Regeln beruhen. Dieselben Erklärungen siehst du in der App hinter den **„Warum?“**-Knöpfen.

Die Abschnitte 1–18 beschreiben die Regeln des früheren Plan-Baukastens (bis Version 1.2). Sie bleiben als
Nachschlagewerk stehen; wo der neue Plan sie weiter nutzt, verweist Abschnitt 0 darauf.

**Wichtig:** Keep.Going ist keine medizinische Beratung. Bei Schmerzen, Vorerkrankungen oder Unsicherheit
frag bitte deine Ärztin oder deinen Arzt.

## So sind die Angaben zu lesen

| Zeichen | Bedeutung |
|---|---|
| ✅ geprüft | Titel, Zeitschrift und Kernaussage wurden über die Zusammenfassung (Abstract) oder einen Bibliotheks-Eintrag geprüft. |
| 🟡 teilweise geprüft | Die Veröffentlichung gibt es sicher. Einzelne Details (z. B. Seitenzahlen oder genaue Zahlen) kommen nur aus Pressemitteilungen oder Zusammenfassungen anderer. |
| ⚪ nicht überprüft | Das Original konnte nicht eingesehen werden. |
| 🔧 Faustregel der App | Keine Studie dahinter, oder die genaue Zahl ist von der App gewählt. Wird in der App auch so gekennzeichnet. |
| 📄 Regel aus deinem Plan | Steht so in deinem Plan-Dokument, ohne eigene Studie. In der App: „Regel aus deinem Plan“. |

Ehrlicher Hinweis: Die Studien wurden über ihre Zusammenfassungen, Bibliotheks-Einträge und Berichte geprüft,
nicht jede im kompletten Volltext. Autoren stehen nur mit Nachnamen da, damit keine Vornamen erfunden werden.
„u. a.“ heißt: Es gibt weitere Autoren.

---

## 0. Dein Plan „Sommer 2027 – Brust & Arme“ (ab Version 2.0)

**Was die App übernimmt:** die 5 Krafttage (Mo Oberkörper A, Di Unterkörper A, Do Oberkörper B, Fr Unterkörper B,
Sa Brust & Arme) mit Übungen, Sätzen × Wiederholungen, RIR, Pausen und Ausführung, das Aufwärmen, die
Technik-Regeln, die Tauschliste und die Gewichtssprünge. Die Übungen und Zahlen stehen in `src/plan/program.ts`;
ein Test prüft sie gegen eine zweite, unabhängig abgeschriebene Fassung des Dokuments.

**Was (noch) nicht eingebaut ist:** Blöcke und Deload-Woche, Zusatzsätze ab Block 2, Cardio (Zone 2),
Ernährung und „Messen und anpassen“. Die 4-Tage-Variante („Samstag streichen und je 2 Sätze Brust und Arme
auf Montag und Donnerstag verteilen“) ist ebenfalls nicht eingebaut.

Das Dokument nennt 9 Regeln aus der Forschung. Für das Training gelten diese:

| Regel im Plan | Quelle | Stand |
|---|---|---|
| Brust und Arme ca. 15–17 Sätze pro Woche, übrige Muskeln ca. 6–12; mithelfende Sätze zählen halb | Pelland u. a. 2025, Schoenfeld u. a. 2017 (siehe 4) | 🟡 / ✅ |
| Höchstens ca. 10 Sätze pro Muskel und Tag, Brust und Arme auf 3 Tage verteilt | Remmert u. a. 2025, Vorabversion (siehe 18.3) | 🟡 |
| Grundübungen 1–2 Wiederholungen in Reserve, kleine Übungen 0–1 | Robinson u. a. 2024, Refalo u. a. 2023 und 2024 (siehe 6, 18.4) | ✅ / 🟡 |
| Übungen mit tiefer Dehnung | Strey u. a. 2026 (im Dokument „Ulster-Metaanalyse“), Kassiano u. a. 2023 | 🟡 |
| Teilwiederholungen in der Dehnung am Satzende | Wolf u. a. 2025 | 🟡 |
| Trizeps über Kopf 2-mal pro Woche | Maeo u. a. 2023 (siehe 18.5) | 🟡 |
| Pausen: Grundübungen 2–3 Minuten, kleine Übungen meist 1–1,5 Minuten | Singer u. a. 2024, Schoenfeld u. a. 2016 (siehe 7) | ✅ |
| Doppelte Progression; +1–2,5 kg (Oberkörper, kleine Übungen) bzw. +2,5–5 kg (Bein-Grundübungen) | ACSM 2009 (2–10 %, siehe 8); die Spannen stehen in deinem Plan | ✅ / 📄 |

### 0.1 Übungen mit tiefer Dehnung

**Erklärung:** Eine Auswertung von 8 Studien fand einen kleinen Vorteil für Training im gedehnten Bereich
gegenüber dem verkürzten Bereich (Effektstärke etwa 0,28). Ganz einig ist sich die Forschung nicht: Eine
Vorabversion von 2024 (nicht in der App zitiert) fand keinen solchen Vorteil für einzelne Muskelbereiche.

- 🟡 Strey, Irigoyen, McMahon, Pinto (2026): *Muscle hypertrophy from partial repetition at long vs. short muscle length: A systematic review and meta-analysis.*
  Sport Sciences for Health 22(1): 1–14.
  https://doi.org/10.1007/s11332-025-01586-5
  Kernaussage über den Eintrag der Ulster University geprüft; Autoren und Zeitschrift über Suchergebnisse,
  Originalseite nicht direkt geöffnet.
- 🟡 Kassiano u. a. (2023), siehe 18.5.

### 0.2 Teilwiederholungen in der Dehnung („Lengthened Partials“)

**Regel in der App:** Bei einigen kleinen Übungen steht in der Ausführung: im letzten Satz Teilwiederholungen
in der Dehnung anhängen. Die Technik-Regel aus dem Plan: nach der letzten vollen Wiederholung 3–5 halbe
Wiederholungen im gedehnten Bereich.

**Erklärung:** In einer Studie mit 30 trainierten Personen brachten halbe Wiederholungen im gedehnten Bereich
ähnlich viel Muskelwachstum wie volle Wiederholungen. Ob das *Anhängen* an volle Wiederholungen zusätzlich
etwas bringt, hat die Studie nicht geprüft – das ist eine Regel aus deinem Plan (📄).

- 🟡 Wolf u. a. (2025, vollständige Autorenliste nicht geprüft): *Lengthened partial repetitions elicit similar muscular adaptations as full range of motion repetitions during resistance training in trained individuals.*
  PeerJ 13: e18904.
  https://doi.org/10.7717/peerj.18904

### 0.3 Regeln aus deinem Plan ohne eigene Studie (📄)

- Aufwärmen: 5 Minuten locker, dann 2–3 Aufwärmsätze bei der ersten Übung je Muskel.
- Technik: 2–3 Sekunden ablassen, zügig hochdrücken; volle Bewegung mit Fokus auf die Dehnung; RIR alle
  2–3 Wochen an einer Maschinen-Übung testen.
- Tage verschieben: Reihenfolge beibehalten, mindestens ein Ruhetag zwischen den beiden Beintagen. Die App
  zeigt einen Hinweis, wenn die Beintage direkt hintereinander liegen (auch Sonntag und Montag).
- Tauschliste: je zwei Alternativen für 11 Übungen, dazu die „oder“-Varianten aus den Tabellen (z. B. T-Bar
  oder Maschine). Beim Tauschen bleiben Sätze, Wiederholungen, RIR und Pause gleich. Die Ausführung aus dem
  Plan zeigt die App nur bei der Original-Übung, weil sie für diese geschrieben ist.
- Kein Fortschritt seit 3 Einheiten: Hinweis zum Tauschen. 🔧 Wie die App „kein Fortschritt“ erkennt: Die
  letzten 3 Einheiten waren nicht besser als die Einheit davor (nicht mehr Gewicht und mit gleichem Gewicht
  nicht mehr Wiederholungen).
- Bei Schulter- oder Ellbogenschmerzen eine Variante aus der Tauschliste wählen. Schmerz ist kein Trainingsreiz.

### 0.4 Gewichtssprünge

**Regel in der App:** Schaffst du in allen Sätzen das obere Ende, schlägt die App mehr Gewicht vor:

- Oberkörper und kleine Übungen (auch kleine Bein-Übungen wie Beinstrecker oder Waden): 📄 +1–2,5 kg bzw. die
  nächste Kurzhantel. 🔧 Die App nimmt den kleinsten üblichen Schritt des Geräts: Kurzhanteln 2 kg, sonst 2,5 kg.
- Bein-Grundübungen (z. B. Kniebeuge, Beinpresse, Rumänisches Kreuzheben): 📄 +2,5–5 kg. 🔧 Die App nimmt
  etwa 5 % des Gewichts, auf 2,5 kg gerundet, mindestens 2,5 und höchstens 5 kg. Grundlage für die 5 %: ACSM 2009
  (2–10 %, siehe 8).

🔧 Wie die App das Dokument liest: „Oberkörper und Isolation“ = alle Oberkörper-Übungen und alle kleinen
Übungen; „Beine und Grundübungen“ = Grundübungen für die Beine. Das Dokument sagt das nicht ganz eindeutig.

### 0.5 Was aus den früheren Abschnitten weiter gilt

- Nach einer Trainingspause weniger Gewicht (Abschnitt 9).
- Leichtere Woche auf Knopfdruck (Abschnitt 16, nur der freiwillige Teil; die Anpassung alle 6 Wochen gibt es nicht mehr).
- Feste Termine wie Padel und Fußball stehen mit in der Woche (Abschnitt 14).

---

## 1. Wie viel Bewegung insgesamt?

**Regel in der App:** Krafttraining an mindestens 2 Tagen pro Woche, dazu Ausdauer. Padel, Fußball und Laufen
zählen zur Bewegung.

**Erklärung:** Die WHO empfiehlt Erwachsenen (18–64 Jahre) pro Woche 150–300 Minuten moderate oder
75–150 Minuten intensive Bewegung (oder eine Mischung), dazu muskelkräftigende Übungen für alle großen
Muskelgruppen an 2 oder mehr Tagen.

- ✅ Bull, Al-Ansari, Biddle u. a. (2020): *World Health Organization 2020 guidelines on physical activity and sedentary behaviour.*
  British Journal of Sports Medicine 54(24): 1451–1462.
  https://doi.org/10.1136/bjsports-2020-102955
  (Die Minutenangaben wurden in der Zusammenfassung geprüft; die „2 Tage Kraft“ über mehrere Quellen, die die Leitlinie zitieren.)

## 2. Aktuelle Gesamt-Empfehlung zum Krafttraining

**Regel in der App:** Alle großen Muskeln mindestens 2-mal pro Woche. Regelmäßigkeit ist wichtiger als der
„perfekte“ Plan. Sätze müssen nicht bis zum völligen Versagen gehen.

**Erklärung:** Das American College of Sports Medicine (ACSM) hat 2026 ein neues Positionspapier veröffentlicht.
Es fasst 137 Übersichtsarbeiten zusammen und ersetzt das Papier von 2009. Laut Pressemitteilung ist das
wichtigste, alle großen Muskelgruppen mindestens 2-mal pro Woche zu trainieren und dranzubleiben. Laut der
Präsentation des ACSM brachten Training bis zum Muskelversagen und komplizierte Periodisierung für gesunde
Erwachsene keine verlässlichen Vorteile.

- 🟡 Currier, D’Souza, Fiatarone Singh, Phillips (2026): *ACSM Position Stand: Resistance Training Prescription for Muscle Function, Hypertrophy, and Physical Performance in Healthy Adults: An Overview of Reviews.*
  Medicine & Science in Sports & Exercise 58(4): 851–872.
  https://doi.org/10.1249/MSS.0000000000003897
  (Volltext nicht eingesehen. Eine konkrete Satzzahl pro Woche aus diesem Papier wird **nicht** verwendet, weil sie nur in Blogs, nicht in einer geprüften Quelle stand.)

## 3. Wie oft pro Woche? (Aufteilung)

**Regel in der App:**
- 1 Kraft-Einheit: Ganzkörper (mit Hinweis, dass 2 besser wären)
- 2–3 Kraft-Einheiten: Ganzkörper A/B/C
- 4–5 Kraft-Einheiten: Oberkörper / Unterkörper (bei 5 zusätzlich ein Ganzkörper-Tag)
- 6 Kraft-Einheiten: Drücken / Ziehen / Beine, jeweils 2-mal

**Erklärung:** Zweimal pro Woche pro Muskel war in einer Meta-Analyse besser als einmal. Wenn die Gesamtzahl
der Sätze gleich ist, hat die genaue Häufigkeit für das Muskelwachstum aber kaum noch einen Einfluss – die
Aufteilung ist dann vor allem eine Frage, was in deine Woche passt.

- ✅ Schoenfeld, Ogborn, Krieger (2016): *Effects of Resistance Training Frequency on Measures of Muscle Hypertrophy: A Systematic Review and Meta-Analysis.*
  Sports Medicine 46(11).
  https://doi.org/10.1007/s40279-016-0543-8
- 🟡 Pelland, Remmert, Robinson, Hinson, Zourdos (2025): *The Resistance Training Dose Response: Meta-Regressions Exploring the Effects of Weekly Volume and Frequency on Muscle Hypertrophy and Strength Gains.*
  Sports Medicine.
  https://doi.org/10.1007/s40279-025-02344-w
  (Band und Seiten nicht geprüft. Vorabversion: https://sportrxiv.org/index.php/server/preprint/view/460)
- 🔧 Welche Aufteilung bei welcher Anzahl genau gewählt wird, ist eine Faustregel der App.

## 4. Wie viele Sätze?

**Regel in der App:** Start mit 2–4 Sätzen pro Übung (je nach Erfahrung, Anzahl Einheiten und Zeit).
Alle 6 Wochen kommt bei regelmäßigem Training (mindestens 75 % der geplanten Einheiten) ein Satz bei den ersten
beiden Grundübungen dazu, höchstens 2 zusätzliche. In der Plan-Übersicht zählt die App die Sätze pro Muskel und
Woche: direkt trainiert = 1, nur mithelfend = 0,5.

**Erklärung:** Mehr Sätze pro Muskel und Woche bringen mehr Muskelwachstum – aber jeder zusätzliche Satz bringt
etwas weniger („abnehmender Zusatznutzen“). Die Zählweise „mithelfend = halb“ stammt aus Pelland u. a. (2025),
dort beschrieb sie die Daten am besten.

- ✅ Schoenfeld, Ogborn, Krieger (2017): *Dose-response relationship between weekly resistance training volume and increases in muscle mass: A systematic review and meta-analysis.*
  Journal of Sports Sciences 35(11).
  https://doi.org/10.1080/02640414.2016.1210197
- 🟡 Pelland u. a. (2025), siehe oben.
- 🔧 Die genauen Startwerte und die Schwelle „75 %“ sind Faustregeln der App.

## 5. Wie viele Wiederholungen?

**Regel in der App:**
- Grundübungen: 8–12 Wiederholungen; bei Fortgeschrittenen die ersten beiden Grundübungen 6–10
- Kleine Übungen (z. B. Bizepscurls): 10–15
- Körpergewicht: Oberkörper 6–15, Beine 12–20 (ohne Zusatzgewicht braucht es mehr Wiederholungen)
- Halteübungen (z. B. Unterarmstütz): Anfänger 20–30 Sekunden, sonst 30–45 Sekunden

**Erklärung:** Eine Netzwerk-Meta-Analyse fand: Muskeln wachsen mit leichten, mittleren und schweren Gewichten
ähnlich gut, wenn die Sätze nah an die Grenze gehen. Für Kraft waren schwere und mittlere Gewichte besser als
leichte. Das ACSM empfahl 2009 Anfängern Gewichte für 8–12 Wiederholungen.

- ✅ Lopez u. a. (2021): *Resistance Training Load Effects on Muscle Hypertrophy and Strength Gain: Systematic Review and Network Meta-analysis.*
  Medicine & Science in Sports & Exercise 53(6): 1206–1216.
  https://doi.org/10.1249/MSS.0000000000002585
- ✅ American College of Sports Medicine (2009): *Progression models in resistance training for healthy adults (Position Stand).*
  Medicine & Science in Sports & Exercise 41(3): 687–708.
  https://pubmed.ncbi.nlm.nih.gov/19204579/
  (2026 durch das neue Papier ersetzt; hier nur als Herkunft der Anfänger-Spanne und der Steigerungs-Regel.)
- 🔧 Die Spannen für Körpergewicht und Halteübungen sind Startwerte der App.

## 6. Wie nah an die Grenze? (RIR = Wiederholungen in Reserve)

**Regel in der App:** Anfänger RIR 2–3 (auch Wiedereinsteiger im ersten Block), sonst RIR 1–2.
Kein Training bis zum völligen Versagen nötig. Ab Version 1.2 gilt für kleine Übungen (z. B. Curls,
Seitheben) eine Wiederholung weniger Reserve: RIR 0–1, bei Wiedereinsteigern im ersten Block 1–2.
Anfänger bleiben überall bei 2–3. Mehr dazu in Abschnitt 18.

**Erklärung:** Eine Meta-Analyse fand keinen nennenswerten Vorteil, wenn Sätze bis zum Muskelversagen gehen,
verglichen mit „kurz davor aufhören“. Eine weitere Auswertung (von den Autoren selbst als vorläufig bezeichnet)
deutet an: Für Muskelwachstum ist es besser, näher an die Grenze zu gehen; für Kraft scheint die Reserve
weniger wichtig. Mehr Reserve für Anfänger, weil sie Technik und Gefühl für „noch 2 gehen“ erst lernen.

- ✅ Refalo, Helms, Trexler, Hamilton, Fyfe (2023): *Influence of Resistance Training Proximity-to-Failure on Skeletal Muscle Hypertrophy: A Systematic Review with Meta-analysis.*
  Sports Medicine 53(3): 649–665.
  https://doi.org/10.1007/s40279-022-01784-y
- ✅ Robinson, Pelland, Remmert, Refalo, Jukic, Steele, Zourdos (2024): *Exploring the Dose–Response Relationship Between Estimated Resistance Training Proximity to Failure, Strength Gain, and Muscle Hypertrophy: A Series of Meta-Regressions.*
  Sports Medicine 54(9): 2209–2231.
  https://doi.org/10.1007/s40279-024-02069-2
- 🟡 ACSM 2026, siehe oben.
- 🔧 „Mehr Reserve für Anfänger“ ist eine Faustregel der App.

## 7. Wie lange Pause zwischen den Sätzen?

**Regel in der App:** Grundübungen 2:00 Minuten, kleine Übungen 1:30. Bei Einheiten mit nur 30 Minuten:
1:30 bzw. 1:00. Im Live-Modus kannst du die Pause jederzeit ändern.

**Erklärung:** Eine Bayes-Meta-Analyse fand einen kleinen Vorteil für Pausen über 60 Sekunden beim
Muskelaufbau; über 90 Sekunden hinaus gab es kaum noch Unterschiede. In einer kleinen Studie mit trainierten
Männern brachten 3 Minuten mehr Kraft und Muskeldicke als 1 Minute.

- ✅ Singer u. a. (2024): *Give it a rest: a systematic review with Bayesian meta-analysis on the effect of inter-set rest interval duration on muscle hypertrophy.*
  Frontiers in Sports and Active Living 6.
  https://doi.org/10.3389/fspor.2024.1429789
- ✅ Schoenfeld u. a. (2016): *Longer Interset Rest Periods Enhance Muscle Strength and Hypertrophy in Resistance-Trained Men.*
  Journal of Strength and Conditioning Research 30(7): 1805–1812.
  https://pubmed.ncbi.nlm.nih.gov/26605807/
  (Einzelne kleine Studie mit 21 Männern.)
- 🔧 Die genauen Zeiten (2:00 / 1:30, bei 30 Minuten kürzer) sind Faustregeln der App.

## 8. Wann mehr Gewicht? (Doppelte Progression)

**Regel in der App:**
1. Du bleibst beim gleichen Gewicht und versuchst jedes Mal eine Wiederholung mehr.
2. Schaffst du in **allen** geplanten Sätzen die obere Zahl (z. B. 3 × 12), steigt das Gewicht um etwa 5 %,
   mindestens um einen Schritt (Langhantel/Maschine/Kabel 2,5 kg, Kurzhanteln 2 kg, Kettlebell 4 kg).
   Dann fängst du wieder unten im Bereich an.
3. Warst du letztes Mal in allen Sätzen unter dem Bereich, schlägt die App einen Schritt weniger vor.

**Erklärung:** Das ACSM empfahl 2009, das Gewicht um 2–10 % zu erhöhen, wenn man 1–2 Wiederholungen mehr als
geplant schafft. Die „doppelte Progression“ (erst Wiederholungen, dann Gewicht) setzt das einfach um.

- ✅ ACSM (2009), siehe oben.
- 🔧 Die 5 %, die Gewichts-Schritte und „ein Schritt weniger“ sind Faustregeln der App. Bei leichten
  Kurzhanteln kann ein Schritt mehr als 10 % sein, weil es keine kleineren Gewichte gibt.

## 9. Nach einer Trainingspause

**Regel in der App:** Lag die letzte Einheit mit einer Übung mehr als 14 Tage zurück, schlägt die App 10 %
weniger Gewicht vor, nach mehr als 28 Tagen 20 % weniger.

**Erklärung:** In einer kleinen Studie trainierten junge Männer entweder 24 Wochen durchgehend oder mit
3-wöchigen Pausen. Nach 24 Wochen war der Muskelzuwachs ähnlich – was in den Pausen verloren ging, kam
beim Wiedereinstieg schnell zurück. Vorsichtig wieder anfangen schützt vor Überlastung.

- ✅ Ogasawara, Yasuda, Ishii, Abe (2013): *Comparison of muscle hypertrophy following 6-month of continuous and periodic strength training.*
  European Journal of Applied Physiology 113(4).
  https://doi.org/10.1007/s00421-012-2511-9
  (Kleine Studie mit 14 Personen.)
- 🔧 Die Grenzen 14 / 28 Tage und die Prozente sind Faustregeln der App.

## 10. Kraft und Ausdauer zusammen

**Regel in der App:** Lauf- und Kraft-Einheiten liegen auf verschiedenen Tagen. Wenn du doch beides an einem
Tag machst: erst Kraft, dann Ausdauer, möglichst mit einigen Stunden Abstand.

**Erklärung:** Eine aktuelle Meta-Analyse (43 Studien) fand: Ausdauer zusätzlich zu Kraft bremst Muskelwachstum
und Maximalkraft nicht nennenswert; nur die Schnellkraft litt etwas, vor allem bei beidem in einer Einheit.
Kraft vor Ausdauer brachte mehr Beinkraft. In einer Studie mit Rugbyspielern waren 0 Stunden Abstand am
schlechtesten, 24 Stunden am besten.

- ✅ Schumann u. a. (2022): *Compatibility of Concurrent Aerobic and Strength Training for Skeletal Muscle Size and Function: An Updated Systematic Review and Meta-Analysis.*
  Sports Medicine 52(3): 601–612.
  https://doi.org/10.1007/s40279-021-01587-7
- ✅ Murlasits, Kneffel, Thalib (2018): *The physiological effects of concurrent strength and endurance training sequence: A systematic review and meta-analysis.*
  Journal of Sports Sciences 36(11): 1212–1219.
  https://doi.org/10.1080/02640414.2017.1364405
- ✅ Robineau u. a. (2016): *Specific Training Effects of Concurrent Aerobic and Strength Exercises Depend on Recovery Duration.*
  Journal of Strength and Conditioning Research 30(3): 672–683.
  https://pubmed.ncbi.nlm.nih.gov/25546450/

## 11. Wie viele Kraft- und Ausdauer-Einheiten je Ziel?

**Regel in der App** (Einheiten pro Woche aus deinem Profil, feste Termine kommen dazu):

| Hauptziel | Ausdauer-Einheiten | Rest |
|---|---|---|
| Muskelaufbau | 0; 1, wenn Ausdauer Nebenziel ist (ab 3 Einheiten) oder Abnehmen Nebenziel (ab 4) | Kraft |
| Abnehmen | 0 bei 2, 1 bei 3, 1 bei 4, 2 bei 5, 2 bei 6 | Kraft |
| Ausdauer | 1 / 2 / 2 / 3 / 4 bei 2 / 3 / 4 / 5 / 6 Einheiten | Kraft |
| Allgemein fit | 1 / 1 / 2 / 2 / 3 bei 2 / 3 / 4 / 5 / 6 (bei 2 Einheiten und festem Sporttermin: 0) | Kraft |

**Erklärung:** Grundlage sind die WHO-Empfehlungen (Kraft an 2 Tagen, dazu Ausdauer). Beim Abnehmen bleibt Kraft
der Kern, damit Muskeln erhalten bleiben: In einer Meta-Analyse bremste ein Kaloriendefizit den Muskelaufbau
(ab etwa 500 kcal pro Tag kam kaum noch Zuwachs), die Kraft aber kaum. Fast alle Studien darin waren mit
untrainierten Personen.

- ✅ WHO 2020, siehe oben.
- ✅ Murphy, Koehler (2022): *Energy deficiency impairs resistance training gains in lean mass but not strength: A meta-analysis and meta-regression.*
  Scandinavian Journal of Medicine & Science in Sports 32(1).
  https://pubmed.ncbi.nlm.nih.gov/34623696/
- 🔧 Die genaue Tabelle ist eine Faustregel der App.

## 12. Laufen: locker und hart

**Regel in der App:**
- Die meisten Läufe sind locker („du kannst in ganzen Sätzen reden“). Start: Anfänger 20, Wiedereinsteiger 25,
  Fortgeschrittene 30 Minuten. Nach einem 6-Wochen-Block, in dem du mindestens 3 von 4 geplanten Einheiten
  geschafft hast, 5 Minuten mehr (höchstens 2-mal, höchstens deine Einheiten-Dauer).
- Ab 2 Läufen pro Woche ist einer etwas länger (+15 Minuten).
- Ab 2 Ausdauer-Einheiten ist eine davon hart: 4×4 Minuten (Anfänger und Wiedereinsteiger: 3×4).
- Anfänger und Wiedereinsteiger: im ersten Block nur lockere Läufe.
- Bei der Angabe „Herz, Kreislauf oder Atmung“: keine harten Intervalle, Hinweis auf Ärztin/Arzt.

**Erklärung:** Erfahrene Ausdauersportler machen etwa 80 % ihrer Einheiten locker und etwa 20 % hart. Das
beschreibt, wie sie trainieren – es ist kein Beweis, dass genau 80/20 am besten ist. 4×4 Minuten hart mit
3 Minuten lockerer Pause verbesserte in einer Studie die maximale Sauerstoffaufnahme (VO2max) stärker als
gleich viel lockeres Laufen.

- ✅ Seiler (2010): *What is best practice for training intensity and duration distribution in endurance athletes?*
  International Journal of Sports Physiology and Performance 5(3): 276–291.
  https://pubmed.ncbi.nlm.nih.gov/20861519/
- ✅ Helgerud u. a. (2007): *Aerobic high-intensity intervals improve VO2max more than moderate training.*
  Medicine & Science in Sports & Exercise 39(4): 665–671.
  https://doi.org/10.1249/mss.0b013e3180304570
  (Kleinere Studie mit jungen Männern.)
- 🔧 Startminuten, +5 Minuten nach einem regelmäßigen Block, „+15 Minuten für den längeren Lauf“, 3×4 für Einsteiger und „erst im
  zweiten Block Intervalle“ sind Faustregeln der App.

## 13. Laufumfang sinnvoll steigern

**Regel in der App:** Vor jedem Lauf zeigt die App: „Heute höchstens etwa X km“ = 10 % mehr als dein längster
Lauf der letzten 30 Tage (wenn du Strecken einträgst).

**Erklärung:** In einer Studie mit über 5000 Läufern (588 071 Läufe) stieg das Risiko für Überlastungs-
Verletzungen, wenn ein einzelner Lauf mehr als 10 % länger war als der längste Lauf der 30 Tage davor. Die
übliche „10 % pro Woche“-Regel zeigte in dieser Auswertung keinen klaren Zusammenhang. Es ist eine
Beobachtungsstudie – sie zeigt einen Zusammenhang, keinen sicheren Beweis.

- ✅ Frandsen, Hulme u. a. (2025): *How much running is too much? Identifying high-risk running sessions in a 5200-person cohort study.*
  British Journal of Sports Medicine 59(17): 1203–1210.
  https://doi.org/10.1136/bjsports-2024-109380

## 14. Padel und Fußball als Belastung

**Regel in der App:** Feste Termine zählen als Training. Am Tag davor und am selben Tag plant die App möglichst
keine Bein-Einheit (Ganzkörper/Unterkörper/Beine) und keine harten Intervalle; am Tag nach Fußball möglichst
auch nicht.

**Erklärung:** Nach einem Fußballspiel kann es mehr als 72 Stunden dauern, bis die Leistung wieder voll da ist
(Müdigkeit durch Muskelschäden, leere Speicher, Flüssigkeitsverlust). Für Padel gibt es dazu keine vergleichbare
Übersicht – die App behandelt es vorsichtshalber ähnlich.

- 🟡 Nédélec u. a. (2012): *Recovery in Soccer: Part I – Post-Match Fatigue and Time Course of Recovery.*
  Sports Medicine 42(12): 997–1015.
  https://hal-insep.archives-ouvertes.fr/hal-01660950
  (Nur Zusammenfassung und Auszüge eingesehen. Untersucht Fußball, nicht Padel.)
- 🔧 Die Tages-Regeln selbst sind Faustregeln der App.

## 15. Verteilung auf die Woche

**Regel in der App:** Die App probiert alle möglichen Verteilungen durch und nimmt die mit den wenigsten
„Strafpunkten“: Einheit am Tag eines festen Termins, gleiche Kraft-Einheiten an zwei Tagen hintereinander,
mehr als 3 Trainingstage am Stück, Tage außerhalb deiner Wunsch-Tage, harte Einheiten direkt vor Padel/Fußball.
Du kannst jede Einheit auf einen anderen Tag legen.

- 🔧 Faustregel der App (abgeleitet aus den Regeln 3, 10 und 14).

## 16. Anpassung alle 6 Wochen und leichtere Woche

**Regel in der App:** Nach 6 Wochen zeigt die App einen Rückblick: Wie viele der geplanten Einheiten hast du
gemacht? Dann: „Plan anpassen“ (neuer Block, ggf. mehr Sätze, längere Läufe, getauschte Übungen bleiben).
Optional: eine leichtere Woche (ein Satz weniger pro Übung, eine Wiederholung mehr in Reserve, kein Steigern).
Hast du dein Profil geändert, schlägt die App vor, den Plan neu zu erstellen.

**Erklärung:** In einer internationalen Befragung (Delphi-Verfahren) einigten sich Trainer darauf, was eine
leichtere Woche („Deload“) ist: eine Zeit mit weniger Trainingsbelastung, um Müdigkeit abzubauen. Das ist
Expertenmeinung – in Studien mit Trainierenden ist es kaum geprüft. Darum ist die leichtere Woche freiwillig.

- ✅ Bell u. a. (2023): *Integrating Deloading into Strength and Physique Sports Training Programmes: An International Delphi Consensus Approach.*
  Sports Medicine – Open 9: 87.
  https://doi.org/10.1186/s40798-023-00633-0
- 🔧 Die 6 Wochen und die Regeln der leichteren Woche sind Faustregeln der App.

## 17. Übungsauswahl und Tauschen

**Regel in der App:** Jede Kraft-Einheit beginnt mit großen Grundübungen, danach kleine Übungen. Bei wenig Zeit
fallen die hinteren Übungen weg. Übungen, die einen Bereich mit angegebenen Beschwerden belasten, werden ersetzt,
wenn es eine Alternative gibt – sonst zeigt die App einen Warnhinweis. Anfänger bekommen keine Klimmzüge, Dips,
Kreuzheben oder hängendes Beinheben, wenn es Leichteres gibt. Nur draußen: nur Übungen mit Körpergewicht.
Tauschen bietet Übungen mit derselben Bewegung oder Muskelgruppe an.

- 🔧 Faustregel der App. Hintergrund: Laut ACSM 2026 zählt vor allem, dass jeder große Muskel regelmäßig genug
  Sätze nah an der Grenze bekommt – nicht eine bestimmte Übung.

## 18. Pläne mit Schwerpunkt (ab Version 1.2)

Du stellst für jede Muskelgruppe eine Stufe ein: **Schwerpunkt**, **Normal** oder **Erhalten**. Für jeden
Bereich (z. B. obere Brust) wählst du deine Übung aus einer Liste. Du kannst mehrere Pläne speichern und
zwischen ihnen wechseln. Ältere Pläne ohne Schwerpunkt laufen nach den Regeln aus Abschnitt 3–17 weiter.

**Wichtig vorab:** Fast alle Quellen in diesem Abschnitt konnten nur über Suchergebnisse und Zusammenfassungen
geprüft werden, weil die Original-Seiten aus der Arbeitsumgebung nicht erreichbar waren. Darum stehen sie auf 🟡.

### 18.1 Sätze pro Woche je Stufe

**Regel in der App:** Ziel pro Muskel und Woche: Schwerpunkt etwa 16 Sätze, Normal etwa 10, Erhalten etwa 4
(bei den Armen genau diese Zahlen; bei den anderen Muskeln ergeben sie sich aus den Bereichen). Anfänger
bekommen 80 %, Fortgeschrittene 120 %. Jeder Bereich hat mindestens 2 Sätze. Gezählt wird wie in Abschnitt 4:
direkt = 1, mithelfend = 0,5.

**Erklärung:** Mehr Sätze bringen mehr Wachstum, aber jeder weitere Satz etwas weniger. Das ACSM nennt rund
10 Sätze pro Muskel und Woche als Richtwert.

- 🟡 Pelland u. a. (2025), siehe Abschnitt 3.
- ✅ Schoenfeld, Ogborn, Krieger (2017), siehe Abschnitt 4.
- 🟡 ACSM 2026, siehe Abschnitt 2.
- 🔧 Die Zahlen 16 / 10 / 4, die Sätze je Bereich und die Faktoren 80 % / 120 % sind Faustregeln der App.

### 18.2 Erhalten statt weglassen

**Regel in der App:** Muskeln auf „Erhalten“ bekommen nur wenige, aber anstrengende Sätze (zum Beispiel Beine:
eine Kniebeuge-Übung und eine Hüft-Übung). Padel und Fußball belasten die Beine zusätzlich.

**Erklärung:** In einer Studie behielten jüngere Erwachsene (20–35 Jahre) ihre Muskeln 32 Wochen lang mit einem
Drittel des vorherigen Trainings; bei Älteren reichte das nicht. Eine Übersichtsarbeit kommt zum Schluss, dass zum
Erhalten wenig Training reicht, solange die Anstrengung hoch bleibt.

- 🟡 Bickel, Cross, Bamman (2011): *Exercise dosing to retain resistance training adaptations in young and older adults.*
  Medicine & Science in Sports & Exercise (Band und Seiten nicht geprüft).
  https://pubmed.ncbi.nlm.nih.gov/21131862/
- 🟡 Spiering u. a. (2021): *Maintaining Physical Performance: The Minimal Dose of Exercise Training.*
  Journal of Strength and Conditioning Research 35(5): 1449–1458. Erzählende Übersicht, keine Meta-Analyse.
  https://pubmed.ncbi.nlm.nih.gov/33629972/
- 🔧 Wie viele Sätze „Erhalten“ genau bedeutet, ist eine Faustregel der App.

### 18.3 Wie oft pro Woche und wie viel pro Einheit?

**Regel in der App:** Bereiche auf Normal oder Schwerpunkt mit mindestens 4 Sätzen kommen an mindestens 2 Tagen
dran. Pro Übung und Tag höchstens 4 Sätze (Fortgeschrittene 5). Pro Muskel und Einheit höchstens etwa 10 Sätze
(mithelfend halb gezählt).

**Erklärung:** Ob ein Muskel ein-, zwei- oder dreimal pro Woche trainiert wird, macht fürs Wachstum kaum einen
Unterschied, wenn die Sätze pro Woche gleich sind. Einmal pro Woche wäre also möglich. Eine noch nicht
begutachtete Auswertung deutet aber an, dass ab etwa 11 Sätzen für einen Muskel in einer Einheit jeder weitere
Satz deutlich weniger bringt. Darum verteilt die App größere Mengen auf mehrere Tage.

- 🟡 Pelland u. a. (2025), siehe Abschnitt 3.
- 🟡 Remmert u. a. (2025): *Is There Too Much of a Good Thing? Meta-Regressions of the Effect of Per-Session Volume on Hypertrophy and Strength.*
  SportRxiv, **Vorabversion, nicht von Fachleuten begutachtet**. Nur über Zusammenfassungen und eine
  Pressemitteilung geprüft; die Zahl „etwa 11“ stammt von dort.
  https://sportrxiv.org/index.php/server/preprint/view/537
- 🔧 Die Grenzen 10 pro Einheit, 4 (bzw. 5) pro Übung und „mindestens 2 Tage“ sind Faustregeln der App.

### 18.4 Wie nah ans Muskelversagen?

**Regel in der App:** Große Übungen RIR 1–2, kleine Übungen RIR 0–1 (der letzte Satz darf bis zum Versagen
gehen). Am Anfang mehr Reserve (siehe Abschnitt 6).

**Erklärung:** Je näher ein Satz am Versagen endet, desto mehr wächst der Muskel im Schnitt. Bei Trainierten
brachte Training bis zum Versagen aber nicht mehr als 1–2 Wiederholungen davor aufzuhören. Dass kleine Übungen
näher an die Grenze gehen als große, wurde nicht gezielt in Studien geprüft.

- ✅ Robinson u. a. (2024), siehe Abschnitt 6.
- ✅ Refalo u. a. (2023), siehe Abschnitt 6.
- 🟡 Refalo u. a. (2024): *Similar muscle hypertrophy following eight weeks of resistance training to momentary muscular failure or with repetitions-in-reserve in resistance-trained individuals.*
  Journal of Sports Sciences 42(1): 85–101.
  https://doi.org/10.1080/02640414.2024.2321021
- 🔧 Die Aufteilung „große Übungen 1–2, kleine 0–1“ ist eine Faustregel der App.

### 18.5 Welche Übung steht oben?

**Regel in der App:** Pro Bereich steht eine Empfehlung oben. Wenn möglich ist das eine Übung, die den Muskel
in der Dehnung belastet. Übungen, die Bereiche mit Beschwerden belasten, bekommen einen Hinweis; die Empfehlung
ist dann die Übung mit den wenigsten solchen Hinweisen. Du kannst jede Übung aus der Liste wählen.

**Erklärung:** Eine Übersichtsarbeit fand: Bewegungen über den ganzen Weg oder im gedehnten Bereich ließen
Muskeln meist mehr wachsen als Bewegungen nur im verkürzten Bereich. Einzelne kleine Studien zu bestimmten Übungen:

- Obere Brust: Schrägbankdrücken ließ den oberen Brustbereich stärker wachsen als flaches Bankdrücken
  (72 untrainierte junge Männer, 8 Wochen; Unterschied nur an einer von drei Messstellen).
- Trizeps: Strecken über Kopf ließ den Trizeps insgesamt etwa 1,4-mal so stark wachsen wie Trizepsdrücken am Kabel
  (21 Personen, 12 Wochen, ein Arm je Übung). Korrigiert in Version 2.0: Vorher stand hier „1,5-mal“; die
  geprüften Zusammenfassungen nennen etwa 1,4-mal für den ganzen Trizeps.
- Bizeps: Schrägbank-Curls eher oberer Teil, Scottcurls eher unterer Teil (63 junge Frauen).
- Beinbeuger: sitzend etwa 14 % Zuwachs, liegend etwa 9 % (20 Personen, ein Bein je Variante).

- 🟡 Kassiano u. a. (2023): *Which ROMs Lead to Rome? A Systematic Review of the Effects of Range of Motion on Muscle Hypertrophy.*
  Journal of Strength and Conditioning Research 37(5): 1135–1144.
  https://pubmed.ncbi.nlm.nih.gov/36662126/
- 🟡 Chaves u. a. (2020): *Effects of Horizontal and Incline Bench Press on Neuromuscular Adaptations in Untrained Young Men.*
  International Journal of Exercise Science 13(6): 859–872.
  https://pmc.ncbi.nlm.nih.gov/articles/PMC7449336/
- 🟡 Maeo u. a. (2023): *Triceps brachii hypertrophy is substantially greater after elbow extension training performed in the overhead versus neutral arm position.*
  European Journal of Sport Science 23(7).
  https://doi.org/10.1080/17461391.2022.2100279
- 🟡 Curl-Studie (2025, Autorenliste nicht vollständig geprüft): *Distinct muscle growth and strength adaptations after preacher and incline biceps curls.*
  International Journal of Sports Medicine 46(5): 334–343.
  https://doi.org/10.1055/a-2517-0509
- 🟡 Maeo u. a. (2021): *Greater Hamstrings Muscle Hypertrophy but Similar Damage Protection after Training at Long versus Short Muscle Lengths.*
  Medicine & Science in Sports & Exercise 53(4): 825–837.
  https://pubmed.ncbi.nlm.nih.gov/33009197/
- 🔧 Welche Übungen zur Auswahl stehen und in welcher Reihenfolge, ist eine Auswahl der App. Laut ACSM 2026
  zählt vor allem, dass der Muskel genug anstrengende Sätze bekommt – nicht eine bestimmte Übung.
  „Eine Übung, die du gerne machst, machst du eher regelmäßig“ ist eine Annahme der App, keine Studie.

### 18.6 Aufteilung auf die Tage

**Regel in der App:** Bis 3 Kraft-Einheiten: Ganzkörper. Bei 4–5: Oberkörper/Unterkörper; wenn die Beine nur
erhalten werden, stattdessen Oberkörper- und Ganzkörper-Tage (und umgekehrt). Ab 6: Drücken/Ziehen/Beine.
Wenn eine Einheit zu lang wird, kürzt die App zuerst Sätze bei „Erhalten“, dann bei kleinen Übungen, und zeigt
das im Plan an.

- 🔧 Faustregel der App (siehe auch Abschnitt 3: Die Aufteilung ist zweitrangig, solange die Sätze pro Woche stimmen).

---

## Weitere Regeln aus Phase 3 (Training mitschreiben)

### Geschätztes Maximum (1RM) bei Bestleistungen

**Regel in der App:** Geschätztes Maximum = Gewicht × (1 + Wiederholungen / 30), nur bei 1–12 Wiederholungen.

- ⚪ Epley (1985): *Poundage Chart. In: Boyd Epley Workout (Body Enterprises, Lincoln, Nebraska), S. 86.*
  Buch, keine Fachzeitschrift. Original nicht eingesehen. Die Formel stammt aus einer Gewichtstabelle für
  Sportler und wurde nicht in einer Studie hergeleitet. Sie ist nur eine Schätzung; bei vielen Wiederholungen
  wird sie ungenauer.

### Intervall-Vorlagen

- **4×4 Minuten:** siehe Regel 12 (Helgerud u. a. 2007).
- **10×200 Meter:** 🔧 Beispiel-Vorlage der App, keine Studie.
- **Tabata (20 s / 10 s, 8 Runden):** ⚪ benannt nach dem bekannten Protokoll von Tabata u. a.; die Originalstudie
  wurde nicht geprüft. Nur als Vorlage, nicht Teil des Plans.

### Vorgeschlagene Pausen im Live-Modus

Grundübungen 2:00, sonst 1:30 – siehe Regel 7.

## Regeln aus Phase 6 (Motivation und Level)

- **Punkte (XP) und Level:** 🔧 Faustregel der App, keine Studie. Ziel: Regelmäßigkeit belohnen, nicht Masse.
  Darum Obergrenzen (höchstens 2 Einheiten pro Tag, höchstens Wochenziel + feste Termine + 2 pro Woche,
  Check-ins höchstens alle 5 Tage, Bestleistung einmal pro Einheit). Die Level-Schwellen sind so gewählt,
  dass man bei 3 Einheiten pro Woche nach etwa einer Woche Level 2 erreicht und die letzten Level erst nach
  vielen Monaten.
- **Weckruf ab 7 Tagen ohne Eintrag:** 🔧 Faustregel der App (eine Woche = ein verpasster Wochenplan).
  Leichtere Gewichte nach Pausen: siehe Regel 9.
- **Sprüche:** 🔧 selbst geschrieben, keine Zitate von Personen. Fakten-Sprüche nutzen nur deine eigenen Daten
  und erscheinen erst ab Mindestwerten (Kraft: erster Wert mind. 3 Wochen alt und mind. 2,5 kg mehr;
  Bauchumfang: mind. 1 cm weniger; Gewicht: geglättet, mind. 1 kg weniger und nur beim Ziel Abnehmen;
  Lauf: ähnliche Strecke ±15 %, 4–17 Wochen früher, mind. 10 Sekunden schneller).
- **Geglättetes Gewicht:** 🔧 zeitgewichteter gleitender Durchschnitt (Zeitkonstante 7 Tage). Übliches
  Rechenverfahren, um Tagesschwankungen auszugleichen; keine Gesundheitsaussage.

## Regeln aus Phase 7 (Fortschritt und Auswertungen)

- **Erkenntnisse:** 🔧 Mindestmengen der App, damit keine Zufallsbefunde als Wahrheit erscheinen:
  Schlaf/Energie und Training erst ab je 3 Check-ins mit Bewertung 7 oder besser und darunter und mindestens
  0,5 Einheiten Unterschied pro Woche – immer mit dem Hinweis „ein Zusammenhang, kein Beweis“.
  Gewichts-Trend erst ab 4 Wiegungen in den letzten 6 Wochen (geglättet, unter 0,1 kg pro Woche = „stabil“).
  Regelmäßigkeit erst, wenn du mindestens 4 Wochen dabei bist. Häufigster Trainingstag erst ab 8 Einheiten
  und mindestens 30 % an einem Tag.
- **Geschätztes Maximum** in der Kraft-Kurve: Epley-Formel, siehe „Geschätztes Maximum (1RM)“ oben (⚪).
- **Bewegtes Gewicht:** 🔧 einfache Summe Gewicht × Wiederholungen der abgehakten Sätze (ohne
  Körpergewichts-Übungen). Ein grobes Maß für die Trainingsmenge, kein Maß für Fortschritt.
