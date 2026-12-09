# Anleitung für Keep.Going

Diese Anleitung erklärt ohne Fachwissen, wie du die App öffnest, benutzt, sicherst und aktuell hältst.

**Stand:** fertig, Version 1.2.0 (Trainingspläne mit Schwerpunkt, eigene Übungswahl, mehrere Pläne). Beim ersten Start führt dich die App durch die Einrichtung.
Unter **Training** erstellt dir die App einen Wochenplan mit Begründungen und schreibt dein Training live mit.
Unter **Check-in** hältst du regelmäßig Gewicht, Maße, Gefühl und Fotos fest. Auf **Heute** siehst du
deine Woche auf einen Blick, dazu Sprüche, deinen Staunen-Moment und dein Level. Unter **Fortschritt** siehst du Kurven und Erkenntnisse.

---

## So liest du die App

Oben auf **Heute** stehen drei Ringe. Je voller ein Ring, desto weiter bist du:

| Ring | Zeigt | Antippen öffnet |
|---|---|---|
| **Woche** (blau) | Einheiten diese Woche von deinem Ziel, z. B. 4/6 (inkl. fester Termine) | Training |
| **Energie** (grün, gelb oder rot) | deine Energie beim letzten Check-in | Check-in |
| **Level** (deine Akzentfarbe) | wie viel Prozent bis zum nächsten Level fehlen | Level-Seite |

Darunter die Woche von Montag bis Sonntag: **gefüllter Kreis mit Haken** = erledigt, **leerer blauer Kreis** =
geplant, **grauer Kreis** = geplant, aber nicht gemacht, **Punkt** = frei. Der Tag mit dem weißen Rand ist heute.

Die Farben haben überall dieselbe Bedeutung:

- **Blau** = Training (Ring „Woche“, Wochenleiste, Kurven unter Training, Kraft und Laufen)
- **Grün / Gelb / Rot** = Befinden: ab 7 von 10 grün, ab 4 gelb, darunter rot (Energie-Ring, Check-in-Bewertungen,
  Gefühl beim Laufen)
- **Deine Akzentfarbe** (Profil → Akzentfarbe) = Knöpfe, Level und Körper-Kurven (Gewicht, Maße)

---

## Wo ist was?

| Was | Wo |
|---|---|
| Die App | https://xelprodigox.github.io/fitness-app/ |
| Der Code (Bauplan der App) | https://github.com/xelprodigox/fitness-app |
| Deine Daten und Fotos | nur auf deinem iPhone, im Speicher der App |
| Die Quellen für den Plan | in der App unter Training → Plan → „Alle Quellen“ und in der Datei `QUELLEN.md` im Code |

Der Code ist öffentlich, deine Daten nicht. Die Internetadresse liefert nur die leere App aus.
Was du einträgst, wird nie verschickt. Eine Sicherheitsregel im Browser verbietet der App sogar,
Daten an fremde Server zu senden.

---

## Einmalig: Veröffentlichung bei GitHub einschalten

Das musst du nur ein einziges Mal machen, damit die App unter der Adresse oben erreichbar ist.

1. Öffne https://github.com/xelprodigox/fitness-app und melde dich an.
2. Tippe oben auf **„Settings“** (Zahnrad). Am iPhone steckt es eventuell im Menü „…“.
3. Links (am iPhone im Menü) auf **„Pages“**.
4. Bei **„Build and deployment“** → **„Source“** die Option **„GitHub Actions“** wählen.
5. Oben auf **„Actions“** tippen, dann links (am iPhone im Menü) auf **„Online stellen“**.
6. Rechts auf **„Run workflow“** und im kleinen Fenster noch einmal auf den grünen Knopf **„Run workflow“**.
7. Nach 1–2 Minuten erscheint ein grüner Haken ✓. Dann ist die App online.
   - Siehst du ein rotes ✗: antippen, dann **„Re-run all jobs“**. Hilft das nicht, schick mir einen Screenshot.

Danach passiert alles automatisch: Jede neue Version, die ich speichere, ist nach 1–2 Minuten online.

---

## Die App aufs iPhone legen

1. Öffne die Adresse **https://xelprodigox.github.io/fitness-app/** in **Safari**.
2. Tippe auf das **Teilen-Symbol** (Quadrat mit Pfeil nach oben). Siehst du es nicht, tippe zuerst auf **„•••“**.
3. Wähle **„Zum Home-Bildschirm“**.
4. Falls ein Schalter **„Als Web-App öffnen“** erscheint: eingeschaltet lassen. Den Namen kannst du hier ändern (z. B. „Keep.Going“). Dann **„Hinzufügen“**.

Die Bezeichnungen können je nach iOS-Version leicht abweichen.

**Wichtig:**
- **Öffne die App immer über das Symbol auf dem Home-Bildschirm.** Sie hat dort einen eigenen Speicher.
  Was du im Safari-Tab einträgst, siehst du in der Home-Bildschirm-App nicht (und umgekehrt).
- **Wenn du das App-Symbol löschst, sind auch alle Daten weg.** Mach vorher ein Backup.
- Die App funktioniert nach dem ersten Öffnen auch **ohne Internet**.

---

## Einrichtung beim ersten Start

Beim ersten Öffnen stellt dir die App ein paar Fragen (etwa drei Minuten):

1. **Über dich:** Alter, Geschlecht (optional), Größe, Gewicht, Trainingserfahrung
2. **Ziele:** eins oder mehrere. Bei mehreren wählst du dein **Hauptziel**.
3. **Training:** Einheiten pro Woche, Dauer, Orte, passende Tage (optional)
4. **Feste Termine:** z. B. Padel am Dienstag (optional)
5. **Einschränkungen:** Beschwerden oder Verletzungen (optional)
6. **Dein Warum:** warum du das machst (optional, aber wichtig)
7. **Staunen-Moment:** ein Tag, an dem dich andere sehen, mit Datum (optional)
8. **Startmaße:** Bauch, Brust, Oberarm, Oberschenkel, Hüfte (optional)

Schließt du die App mittendrin, geht es beim nächsten Öffnen an derselben Stelle weiter.

**Neues iPhone?** Auf dem ersten Bildschirm gibt es „Backup wiederherstellen“. Dann musst du nichts neu eingeben.

## Angaben ändern

**Profil → Deine Angaben** → den Bereich antippen (z. B. „Training“) → ändern → **„Speichern“**.

---

## Dein Trainingsplan

Den Plan rechnet die App selbst aus festen Regeln aus – ohne KI und ohne Internet.
Grundlage sind deine Angaben aus dem Profil: Ziel, Erfahrung, Einheiten pro Woche, Zeit pro Einheit,
Trainingsort, Lieblingstage, feste Termine (Padel, Fußball) und Beschwerden.

**Plan erstellen:** Unten auf **Training** → **„Plan erstellen“**. Dann drei Schritte:

1. **Schwerpunkt:** Tipp oben auf einen Vorschlag (**Ausgewogen**, **Brust & Arme**, **Oberkörper**, **Beine & Po**)
   oder stell für jede Muskelgruppe selbst ein:
   - **Schwerpunkt** = viel (etwa 16 Sätze pro Woche),
   - **Normal** = etwa 10 Sätze pro Woche,
   - **Erhalten** = wenige, aber anstrengende Sätze, damit nichts verloren geht.
   Unter jeder Gruppe siehst du sofort, wie viele Sätze pro Woche daraus werden.
   Padel und Fußball belasten deine Beine zusätzlich – darum reicht dort oft „Erhalten“.
2. **Übungen:** Für jeden Bereich (z. B. **obere Brust**) stehen mehrere Übungen zur Auswahl.
   Oben steht die **Empfehlung** der App, mit **„Warum diese Empfehlung?“** und Quelle.
   Nimm die Übung, bei der du dich am wohlsten fühlst. Gelb markiert: Die Übung belastet einen Bereich,
   bei dem du Beschwerden angegeben hast. Bei „Normal“ und „Erhalten“ siehst du zuerst nur die gewählte Übung –
   **„… andere Übungen zeigen“** klappt die Liste auf.
3. **Vorschau:** Für jeden Bereich steht genau da, was du machst, zum Beispiel
   „Schrägbank-Curls: 7 Sätze · an 2 Tagen (4 + 3) · 10–15 Wdh. · RIR 0–1“.
   Darunter die Sätze pro Muskel und deine Woche. Gib dem Plan einen Namen und tipp auf **„Plan speichern und starten“**.

**Wie nah ans Muskelversagen?** Große Übungen (z. B. Bankdrücken): **RIR 1–2**, also aufhören, wenn noch 1–2 saubere
Wiederholungen gegangen wären. Kleine Übungen (z. B. Curls, Seitheben): **RIR 0–1**, der letzte Satz darf bis
zum Versagen gehen. Am Anfang (Anfänger, oder im ersten Block nach einer Pause) plant die App etwas mehr Reserve ein.

**„Reicht der Bizeps nicht einmal pro Woche?“** Laut Studien wächst ein Muskel ähnlich gut, egal ob er ein-, zwei-
oder dreimal pro Woche drankommt – solange die Sätze pro Woche gleich sind. Eine noch nicht begutachtete
Auswertung deutet aber an, dass mehr als etwa 10–11 Sätze für einen Muskel an einem Tag kaum noch zusätzlich bringen.
Darum verteilt die App größere Mengen auf 2 Tage. Das steht auch hinter den „Warum?“-Knöpfen.

**Mehrere Pläne:** Unter **„Ganzer Plan mit „Warum?““** → **„Deine Pläne“**:
- **„Neuen Plan erstellen“**: Der neue Plan wird aktiv, der bisherige bleibt gespeichert.
- **„Zu diesem Plan wechseln“**: Der gespeicherte Plan wird aktiv und beginnt in dieser Woche neu.
- **„Ändern“** / **„Schwerpunkt & Übungen ändern“**: dieselben drei Schritte, der Plan behält seinen Block.
- **„Löschen“**: nur für gespeicherte Pläne. Deine eingetragenen Einheiten bleiben immer erhalten.

Ältere Pläne (vor Version 1.2) heißen **„Plan ohne Schwerpunkt“** und laufen normal weiter.
Über **„Schwerpunkt wählen“** kannst du sie umstellen.

**Diese Woche:** Oben im Training-Tab siehst du Montag bis Sonntag. Padel und Fußball stehen als
**„fest“** drin, die App plant drumherum. Erledigte Einheiten bekommen einen Haken.
Rechts oben steht, in welcher Woche des 6-Wochen-Blocks du bist.

**Eine Einheit ansehen:** Einheit in der Woche antippen. Du siehst jede Übung mit
**Sätzen × Wiederholungen**, **RIR** (so viele Wiederholungen sollen noch „im Tank“ bleiben) und **Pause**.
Darunter steht ein **Gewichts-Vorschlag** aus deinem letzten Training, z. B. „Bleib bei 62,5 kg und
versuch 1 Wiederholung mehr“. Beim ersten Mal wählst du selbst ein Gewicht, lieber etwas zu leicht.

**„Warum?“:** Überall, wo dieser Knopf steht, erklärt die App in 1–3 Sätzen, warum sie es so plant,
und nennt die Quelle. Steht dort „Faustregel der App“, gibt es dafür keine eigene Studie.

**Übung tauschen:** In der Einheit an der Übung **„Tauschen“** → Alternative für dieselbe Bewegung wählen.
Wiederholungen und Pause passen sich an. Der Tausch bleibt auch beim nächsten 6-Wochen-Block erhalten.
Willst du eine Übung überall im Plan ändern, nimm lieber **„Schwerpunkt & Übungen ändern“**.

**Anderer Tag:** In der Einheit ganz unten **„Anderer Tag?“** → Tag wählen. Liegt dort schon eine
Einheit, tauschen beide die Tage.

**Starten:** In der Einheit **„Einheit starten“** oder auf **Heute** bei **„Nächste Einheit“**.
Die Übungen stehen dann schon drin, mit Ziel und vorgeschlagenem Gewicht.
**Wichtig:** Die Wiederholungen sind dort nur als Ziel vorausgefüllt – trag ein, was du wirklich geschafft hast,
sonst stimmen die nächsten Vorschläge nicht.

**So steigert der Plan das Gewicht:** Schaffst du in allen Sätzen die obere Zahl (z. B. 12), schlägt die App
beim nächsten Mal mehr Gewicht vor. Schaffst du die untere Zahl nicht, etwas weniger.
Nach mehr als 2 Wochen Pause startet sie etwas leichter.

**Alle 6 Wochen:** Erscheint oben **„Zeit für ein Update“**. Die App zeigt, wie viele Einheiten du geschafft hast.
- **„Plan anpassen“**: neuer Block. Warst du regelmäßig da, gibt es etwas mehr Sätze und längere Läufe.
- **„Erst eine leichtere Woche“**: eine Woche mit weniger Sätzen und mehr Reserve, dann anpassen.
- **„Später“**: erinnert dich in 3 Tagen wieder.

**Profil geändert?** Dann fragt die App, ob sie den Plan neu erstellen soll. Schwerpunkt, gewählte Übungen und Name
bleiben dabei gleich. **„Plan behalten“** lässt alles, wie es ist.

**Mehr:** **„Ganzer Plan mit „Warum?““** zeigt den Aufbau, alle Begründungen, die Sätze pro Muskel und Woche,
**„Diese Woche leichter trainieren“** und **„Plan neu erstellen“**. Unter **„Alle Quellen“** steht jede Studie
mit Link und dem Hinweis, wie gründlich sie geprüft wurde.

Ohne Plan trainieren geht weiter: Im Training-Tab unter **„Frei trainieren“**.

> Der Plan ist keine medizinische Beratung. Bei Schmerzen oder Vorerkrankungen frag vorher einen Arzt.
> Tut eine Übung weh: abbrechen und tauschen.

---

## Check-in und Fortschrittsfotos

Unten auf **Check-in** tippen.

**Der erste Check-in ist der Start-Check-in.** Danach erinnert dich die App im eingestellten Rhythmus –
nur beim Öffnen der App, ohne Benachrichtigung. Den Rhythmus stellst du auf der Check-in-Seite unter
**Rhythmus** ein: **wöchentlich** (mit Wochentag) oder **monatlich** (mit Tag im Monat).

**So geht ein Check-in:**
1. **„Check-in starten“** (bzw. „Start-Check-in machen“) antippen.
2. Gewicht und Maße eintragen. Unter jedem Feld steht dein Wert vom letzten Mal.
   Am besten morgens vor dem Frühstück, immer unter gleichen Bedingungen.
3. Gefühl, Energie und Schlaf von 1 bis 10 antippen, optional eine Notiz.
4. **Fotos:** Auf „Vorne“, „Seite“ oder „Rücken“ tippen. Die Kamera öffnet sich in der App.
   - Beim ersten Mal fragt das iPhone, ob die App die Kamera benutzen darf → **Erlauben**.
   - **Selbstauslöser:** „Sofort“, „3 s“ oder „10 s“. Mit 10 Sekunden hast du Zeit, das iPhone hinzustellen
     und zurückzutreten.
   - **Posen-Hilfe:** Ab dem zweiten Mal liegt dein letztes Foto halb durchsichtig über dem Kamerabild.
     Stell dich so hin, dass du dich damit deckst – dann sind die Fotos vergleichbar.
   - Oben rechts wechselst du zwischen Front- und Rückkamera. **„Galerie“** nimmt ein vorhandenes Foto.
   - „Passt das Foto?“ → **„Foto nehmen“** oder **„Nochmal“**.
5. **„Speichern“**.

Die Fotos werden verkleinert gespeichert (spart Platz) und liegen **nur in der App** – nicht in deiner
Foto-Galerie und nirgends im Internet. Nur wenn du ein Foto antippst und **„Teilen / Sichern“** wählst,
gibst du es bewusst heraus.

**Nur Gewicht eintragen:** Für zwischendurch, z. B. wenn du dich öfter wiegst. Zählt in der Gewichtskurve,
ersetzt aber keinen Check-in.

**Fotos vergleichen:** Im Check-in oder unter **Fortschritt → Fotos vergleichen**. Oben die Ansicht wählen
(vorne, Seite, Rücken), darunter zwei Tage. Standard ist dein Start gegen das neueste Foto.
**Schieberegler:** mit dem Finger über das Bild ziehen – links vorher, rechts nachher. Oder **Nebeneinander**.

**Ändern oder löschen:** Unter **„Bisher“** einen Check-in antippen → **„Bearbeiten“** oder **„Check-in löschen“**.

---

## Motivation: Sprüche, Level, Weckruf

**Sprüche:** Oben auf **Heute**, nach dem Training und nach einem Check-in steht ein Spruch. Es gibt zwei Arten:
- **„Die werden staunen“** – ein Bild im Kopf, wie andere dich sehen werden.
- **Fakten aus deinen Daten** – z. B. „Bankdrücken: +10 kg seit Oktober“. Diese erscheinen nur, wenn
  deine Einträge die Zahlen wirklich hergeben (z. B. Kraft erst nach 3 Wochen, Bauchumfang ab 1 cm weniger).

Der gleiche Spruch kommt nicht ständig wieder. Unter **Profil → Sprüche** kannst du **eigene Sprüche**
hinzufügen und einzelne Sprüche **ausschalten** („An“/„Aus“ antippen).

**Staunen-Moment:** Hast du einen eingetragen (z. B. Urlaub), zeigt Heute den Countdown und ungefähr,
wie viele Einheiten bis dahin noch liegen (Wochen × deine Einheiten pro Woche inkl. fester Termine).

**Level:** Für Regelmäßigkeit bekommst du Punkte (XP). Antippen des Level-Rings auf Heute zeigt alle Regeln
und alle 12 Level – von **Neustarter** bis **Maschine**.

| Wofür | Punkte |
|---|---|
| Einheit abgeschlossen (ab 10 Minuten, Gym ab einem abgehakten Satz) | 20 |
| Wochenziel geschafft | 50 |
| Check-in | 30 |
| Check-in mit Fotos | +15 |
| Einheit mit Bestleistung | 10 |

**Fair:** Mehr als 2 Einheiten am Tag und mehr als (Wochenziel + feste Termine + 2) pro Woche bringen keine
Extrapunkte. Check-ins zählen höchstens alle 5 Tage. Die Punkte rechnet die App immer neu aus deinen Einträgen –
löschst du eine Einheit, fallen ihre Punkte weg. Das sind Faustregeln der App, keine Studie.

Steigst du ein Level auf, feiert die App das beim nächsten Öffnen mit einer kurzen Animation und zeigt,
was du seit dem letzten Level geschafft hast. **„Weiter“** schließt die Feier.

**Weckruf:** Hast du **eine Woche oder länger** nichts eingetragen (kein Training, kein Check-in), zeigt
Heute beim Öffnen zuerst einen ehrlichen Weckruf: dein Startfoto, dein Warum, deinen Staunen-Moment und was
du schon geschafft hast. Darunter ein großer Knopf **„Nächste Einheit starten“** (oder „Plan für diese Woche
zeigen“). **„Später“** blendet ihn für heute aus. Nach mehr als 2 Wochen Pause plant die App die Gewichte
automatisch etwas leichter ein.

Es gibt **keine Benachrichtigungen**. Alles erscheint nur, wenn du die App öffnest.

---

## Fortschritt: Kurven und Erkenntnisse

Unten auf **Fortschritt** tippen. Von oben nach unten:

- **Erkenntnisse:** kurze Sätze aus deinen Daten, z. B. „In den letzten 4 Wochen: 11 von 12 geplanten Einheiten“.
  Ein Satz erscheint **nur, wenn genug Daten da sind** (z. B. Schlaf und Training erst ab je 3 Check-ins mit
  guter und mit schlechter Bewertung). Am Anfang steht hier deshalb „Noch zu wenig Daten“ – das ist richtig so.
  Wo zwei Dinge zusammen auftreten, steht ausdrücklich „ein Zusammenhang, kein Beweis“.
- **Gewicht:** Punkte = gewogen, Linie = geglätteter Durchschnitt. Das Gewicht schwankt von Tag zu Tag;
  die Linie zeigt den Trend.
- **Maße:** oben das Maß wählen (Bauch, Brust, Oberarm …).
- **Training pro Woche:** Balken pro Woche, wahlweise **Einheiten** (mit Linie für deinen Plan) oder
  **Bewegtes Gewicht** (Gewicht × Wiederholungen im Gym). Die aktuelle Woche läuft noch.
- **Kraft pro Übung:** Übung auswählen, dann **Schwerstes Gewicht** oder **Geschätztes Maximum**
  (Schätzung nach der Epley-Formel, siehe `QUELLEN.md`).
- **Laufen:** **Tempo** (Minuten pro Kilometer, weiter oben = schneller) oder **Strecke**.
- **Gefühl, Energie, Schlaf:** deine Bewertungen aus den Check-ins.

**Bedienung:** Auf ein Diagramm tippen oder den Finger seitlich darüber ziehen – über dem Diagramm steht dann
der genaue Wert mit Datum. **„Alle Werte als Liste“** klappt alle Zahlen als Tabelle auf.

Kurven erscheinen ab zwei Werten. Vorher steht dort, was du eintragen musst.

---

## Training mitschreiben

Unten auf **Training** tippen. Unter **„Frei trainieren“** startest du eine Einheit ohne Plan oder trägst sie ein.

**Gym (live)**
1. Kachel **„Gym“** antippen. Die Leiste unten verschwindet, damit du dich nicht vertippst.
2. **„Übung hinzufügen“** → suchen (z. B. „bank“) oder nach Muskelgruppe filtern → Übung antippen.
   Hast du die Übung schon einmal gemacht, stehen die Werte vom letzten Mal schon drin.
3. Gewicht und Wiederholungen bei Bedarf ändern. Änderst du das Gewicht im ersten Satz,
   übernehmen die folgenden Sätze es automatisch.
4. Nach dem Satz auf den **runden Haken** tippen. Die Pause startet von selbst.
   Unten siehst du die Restzeit, mit **−15 / +15** änderst du sie, **„Weiter“** beendet die Pause.
5. **RIR** (optional): Wie viele Wiederholungen wären noch gegangen? Tipp auf „RIR ?“ für die Erklärung.
6. Schaffst du mehr als je zuvor, feiert die App das mit **„Neue Bestleistung!“**: schwerstes Gewicht,
   meiste Wiederholungen mit einem Gewicht, längste Zeit (z. B. Unterarmstütz) oder bestes
   **geschätztes Maximum** – so viel würdest du rechnerisch genau einmal schaffen.
   Beim allerersten Mal einer Übung gibt es noch keine Bestleistung, da legst du die Messlatte.
7. Fertig? Oben auf **„Beenden“** → optional Anstrengung (1–10) und Notiz → **„Speichern“**.

Das **ⓘ** an einer Übung zeigt kurze Ausführungshinweise. Über **„…“** kannst du eine Übung nach oben
oder unten schieben oder entfernen. Eine Übung fehlt? In der Auswahl ganz unten **„Eigene Übung anlegen“**.

**Laufen:** Kachel **„Laufen“** → die Stoppuhr läuft. Am Ende **„Beenden“**, Strecke eintragen,
das Tempo rechnet die App aus. Puls und Gefühl sind optional. Es gibt kein GPS.

**Intervalle:** Kachel **„Intervalle“** → Vorlage wählen (4×4 Minuten, 10×200 Meter, Tabata) oder selbst
einstellen → **„Starten“**. Bei jedem Wechsel gibt es einen Ton, in den letzten 3 Sekunden ein kurzes Piepen.
Bei Strecken-Intervallen tippst du am Ende jeder Strecke auf **„Geschafft“**.
Eigene Einstellungen kannst du mit **„Als eigene Vorlage speichern“** behalten.

**Padel, Fußball, andere Sportart:** Kachel antippen → Datum, Dauer, Match oder Training, Anstrengung →
**„Speichern“**. Die Dauer schlägt die App aus deinen festen Terminen vor.

**Vergessen mitzuschreiben?** Unter den Kacheln auf **„Nachtragen“**.

### Wenn du die App zwischendurch schließt

Kein Problem: Alles wird sofort gespeichert. Stoppuhr, Pause und Intervall-Timer laufen im Hintergrund
rechnerisch weiter. Öffnest du die App wieder, bist du direkt zurück in deiner Einheit.
Oben auf **Heute** und **Training** erscheint außerdem die Leiste **„Läuft gerade“**.

**Aber:** Töne kommen nur, solange die App offen und im Vordergrund ist. Ist das Handy gesperrt, hörst du
das Pausenende nicht. Während einer Einheit hält die App deshalb den Bildschirm an.

### Verlauf, ändern, löschen

Unter den Kacheln steht dein **Verlauf**. Oben filterst du nach Sportart. Eine Einheit antippen →
**„Bearbeiten“** (bei Gym zusätzlich **„Sätze bearbeiten“**) oder **„Einheit löschen“**.

### Töne

**Profil → Töne im Training:** An oder Aus, mit **„Ton testen“** prüfst du die Lautstärke.

---

## Backup machen

Ein Backup ist eine Datei (ZIP) mit allen deinen Daten und Fotos.

1. In der App unten auf **Profil** → **Backup und Wiederherstellen**.
2. **„Backup erstellen“** tippen. Die App packt alles zusammen.
3. **„Backup sichern“** tippen. Das Teilen-Menü öffnet sich.
4. Wähle **„In Dateien sichern“** → **„Auf meinem iPhone“** → **„Sichern“**.
   Oder schick die Datei per **AirDrop** an deinen Mac.

Wo speichern?
- **Auf meinem iPhone:** Die Datei bleibt privat. Geht das iPhone verloren, ist das Backup aber auch weg.
- **Per AirDrop auf den Mac:** Die Datei bleibt privat und ist sicher, auch wenn das iPhone verloren geht. **Empfohlen.**
- **iCloud Drive:** Sicher vor Verlust, aber dann liegt die Datei (mit deinen Fotos) bei Apple.

Die App erinnert dich beim Öffnen, wenn dein letztes Backup zu lange her ist (Standard: 4 Wochen).
Das kannst du auf derselben Seite unter „Erinnerung“ ändern.

---

## Backup wiederherstellen

Zum Beispiel auf einem neuen iPhone oder nach versehentlichem Löschen.

1. App öffnen → **Profil** → **Backup und Wiederherstellen**.
2. **„Backup-Datei auswählen“** tippen und die ZIP-Datei auswählen.
3. Die App zeigt dir, von wann das Backup ist und was drin ist.
4. **„Wiederherstellen“** tippen.

Achtung: Dabei werden **alle aktuellen Daten auf dem Gerät ersetzt**.

---

## Alles einmal ausprobieren (ca. 15 Minuten)

Am besten nach dem Update auf Version 1.2.0 einmal durchgehen. Vorher ein Backup machen (siehe unten).

0. **Neuer Plan (neu in 1.2):** Training → „Ganzer Plan mit „Warum?““ → ganz unten **„Neuen Plan erstellen“**.
   Vorschlag **„Brust & Arme“** antippen, bei **Rücken** auf „Normal“ lassen. Weiter → bei **„Obere Brust“** deine
   Lieblingsübung wählen → Weiter → in der Vorschau die Sätze, Tage, Wiederholungen und RIR ansehen → speichern.
   Danach unter **„Deine Pläne“** einmal zum alten Plan zurückwechseln und wieder zum neuen.
1. **Heute:** Oben die drei Ringe (Woche, Energie, Level) und darunter deine Woche von Montag bis Sonntag.
   Dann ein Spruch, die nächste Einheit und dein Staunen-Moment mit Countdown.
   Tipp auf den **Level-Ring** → großer Ring mit deinen XP, alle Regeln und alle Level.
2. **Training:** Eine Einheit aus dem Plan starten, einen Satz abhaken, beenden. Danach steht ein Spruch und
   „+20 XP“ (oder mehr) im Hinweis oben.
3. **Check-in:** „Check-in starten“, Gewicht eintragen, ein Foto mit dem Selbstauslöser machen, speichern.
4. **Fortschritt:** Gewichtskurve antippen und den Finger seitlich ziehen. „Alle Werte als Liste“ aufklappen.
   Unter „Training pro Woche“ zwischen „Einheiten“ und „Bewegtes Gewicht“ wechseln.
5. **Profil → Sprüche:** einen eigenen Spruch hinzufügen, einen anderen ausschalten.
6. **Profil → Backup erstellen** und in „Dateien“ sichern. Die Meldung nennt die Zahl der Fotos.
7. **Flugmodus an**, App schließen und neu öffnen: Sie muss trotzdem starten. Danach Flugmodus wieder aus.

Wenn etwas davon nicht so aussieht wie beschrieben: Bildschirmfoto machen und mir schicken.

---

## Updates einspielen

Du musst nichts installieren. Wenn eine neue Version online ist, erscheint beim Öffnen der App oben
die Leiste **„Eine neue Version ist da“**. Tippe auf **„Aktualisieren“**. Deine Daten bleiben erhalten.

Erscheint die Leiste nicht, obwohl ich eine neue Version angekündigt habe:
App ganz schließen (vom unteren Rand hochwischen und die App wegwischen) und neu öffnen.
Manchmal braucht es zwei Anläufe.

---

## Alles auf Anfang

**Profil → Alle Daten löschen.** Zur Sicherheit musst du LÖSCHEN eintippen.
Danach startet die Einrichtung neu. Das geht nur mit einem Backup wieder rückgängig.

---

## Wenn etwas nicht klappt

| Problem | Lösung |
|---|---|
| Die Adresse zeigt „404“ | Die Veröffentlichung ist noch nicht eingeschaltet oder läuft noch. Siehe „Einmalig“ oben, 2 Minuten warten. |
| Meine Daten sind weg | Öffnest du die App über das Home-Bildschirm-Symbol? Der Safari-Tab hat einen eigenen Speicher. Sonst: Backup wiederherstellen. |
| „Dauerhafter Speicher: Nicht bestätigt“ | Deine Daten sind trotzdem gespeichert. Safari entscheidet selbst, ob es dauerhaften Speicher zusagt; ohne Zusage dürfte iOS die Daten nur bei extrem knappem Speicher löschen. Öffne die App vom Home-Bildschirm und tippe im Profil auf „Erneut anfragen“. Wichtigster Schutz: regelmäßige Backups. |
| Kein Ton am Ende der Pause | Profil → Töne im Training → „Ton testen“. Lautstärke hoch, Lautlos-Schalter bzw. Fokus prüfen. Bei gesperrtem Bildschirm gibt es keinen Ton. |
| Bildschirm geht während des Trainings aus | Die App bittet iOS, den Bildschirm anzulassen. Klappt das nicht, unter Einstellungen → Anzeige & Helligkeit → Automatische Sperre eine längere Zeit wählen. |
| Training kann nicht gestartet werden | Es läuft noch eine Einheit (Leiste „Läuft gerade“). Erst beenden oder verwerfen. |
| Der Plan legt eine Einheit auf einen ungünstigen Tag | In der Einheit „Anderer Tag?“ wählen. In sehr vollen Wochen findet die App nicht immer einen idealen Tag. |
| Eine Übung tut weh oder passt nicht | Abbrechen, in der Einheit auf „Tauschen“ tippen. Bei anhaltenden Schmerzen zum Arzt. |
| Kein Gewichts-Vorschlag | Den gibt es erst, wenn du die Übung einmal mit Gewicht gespeichert hast. |
| Die Vorschläge passen nicht | Im Live-Modus die echten Wiederholungen eintragen, nicht die vorausgefüllten Ziele stehen lassen. |
| „Woche“ oder Haken stimmen nicht | Die Woche beginnt am Montag. Eine Einheit zählt für den Plan, wenn du sie aus dem Plan startest oder am geplanten Tag die gleiche Sportart einträgst. |
| Kamera bleibt schwarz oder „darf die Kamera nicht benutzen“ | Beim Nachfragen „Erlauben“ tippen. Sonst: iPhone-Einstellungen → Apps → Safari → Kamera → „Fragen“ oder „Erlauben“, App neu öffnen. Notfalls „Foto wählen“: Dann öffnet sich die iPhone-Kamera bzw. die Galerie (ohne Posen-Hilfe). |
| Speicher wird knapp | Fotos brauchen am meisten Platz (je nach Motiv einige hundert KB pro Foto). Im Profil unter „Deine Daten“ steht, wie viel die App belegt. Backup machen, alte Check-ins mit Fotos ggf. löschen. |
| Der Weckruf erscheint, obwohl ich trainiert habe | Er kommt nach 7 Tagen ohne Eintrag. Training nachtragen (Training → Nachtragen) oder „Später“ tippen – dann ist er für heute weg. |
| Weniger Punkte als erwartet | Es zählen höchstens 2 Einheiten pro Tag und pro Woche höchstens Wochenziel + feste Termine + 2. Einheiten unter 10 Minuten und Gym ohne abgehakten Satz zählen nicht. |
| Unter „Fortschritt“ stehen keine Erkenntnisse | Normal am Anfang. Sätze erscheinen erst, wenn genug Daten da sind (meist nach 4 Wochen). |
| Eine Kurve fehlt | Kurven erscheinen ab zwei Werten an verschiedenen Tagen. |
| Backup-Datei lässt sich nicht öffnen | Nur ZIP-Dateien aus dieser App funktionieren. Die App sagt dir, was nicht stimmt. Deine Daten bleiben dabei unverändert. |

---

*Diese App ist keine medizinische Beratung. Bei Schmerzen, Verletzungen oder Vorerkrankungen sprich vor dem Training mit einem Arzt oder Physiotherapeuten.*
