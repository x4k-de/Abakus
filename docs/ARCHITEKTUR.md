# Architektur & Berechnung

## Aufbau

| Bereich | Datei(en) |
|---|---|
| Datenmodell | `src/lib/types.ts` |
| Lokale Datenbank (IndexedDB) | `src/lib/db.ts` |
| Berechnung | `src/lib/calc.ts` |
| HVB-PDF-Erkennung | `src/lib/import/hvb.ts`, Textauslese `pdfText.ts` |
| Krypto-CSV | `src/lib/import/crypto.ts` |
| Import-Ablauf / Duplikate | `src/lib/import/importService.ts` |
| Backup | `src/lib/backup.ts` |
| Kurse | `src/lib/prices.ts` |
| PDF-Text / Texterkennung | `src/lib/import/pdfText.ts`, `pdfLines.ts`, `scripts/copy-ocr.mjs` |
| Oberfläche | `src/pages/*`, `src/components/*` (Icons: `icons.tsx`) |
| Mobile Ansicht | `src/mobile/*` (Auswahl der Ansicht: `src/lib/view.ts`), Entwurf in `MOBILE-DESIGN.md` |
| Gemeinsame Logik beider Ansichten | `src/lib/bookings.ts`, `src/lib/usePriceRefresh.ts`, Formulare in `PositionDetail.tsx` |
| Design | `src/styles.css` (Farben und Schatten als Variablen in `:root`) |

Es gibt keinen Server. Die App ist eine statische Webseite; Daten liegen in der IndexedDB des Browsers.
Netzwerkzugriffe: nur für Kurse – CoinGecko für Krypto (es werden nur Coin-Namen übertragen) und onvista für
Wertpapiere (es wird nur die ISIN übertragen, keine Stückzahlen oder Beträge). Beim Öffnen des Depots werden
Kurse, die nicht von heute sind, automatisch nachgeladen; manuell eingetragene Kurse bleiben unangetastet.

## Design

Nach Martins Vorlagen (Glas-Karte mit Leuchtkante, Neumorphism-Bedienfeld):

- **Farben:** Hintergrund und Kartenflächen in dunklen Grautönen; Grün (#8EB69B #DAF1DE, Glow #7FF5BD) nur für
  Leuchteffekte und Schrift.
- **3D-Karten** (`--card3d` in `:root`): helle Lichtkante oben/links, dunkle Unterkante, zwei Stufen
  Kartendicke und ein tiefer, weicher Schatten. Gilt für `.hero`, `.stats`, `.list-panel`, `.kv-panel`, `.card`
  und die Tab-Leiste.
- **Glas-Karte** (`.hero`): oben graue Fläche mit feinen Höhenlinien, unten ein leuchtender Glasteil
  (`.hero-glass`) mit grüner Leuchtkante; darunter ein grüner Lichtschein. Der Depotwert ist groß und kräftig.
- Eingelassene Elemente (Eingaben, aktiver Reiter) mit `--inset`. Hinweise als Punkt statt Etikett.

Vorher-/Nachher-Bilder (mit erfundenen Demo-Daten) liegen in `docs/screenshots/`.

## Datenmodell

- **Asset** = Wertpapier oder Coin (ISIN/WKN bzw. Kürzel, aktueller Kurs, ggf. `closedAt`).
- **Booking** = eine Buchung: `kauf`, `verkauf`, `dividende`, `zinsen`, `einlieferung`, `auslieferung`,
  `transfer`, `gebuehr`, `steuer`. Beträge immer in EUR und positiv; Fremdwährung zusätzlich in
  `currency`, `priceOriginal`, `fxRate`. `reference` = Bank-Referenz zur Duplikat-Erkennung.

## Berechnung (Durchschnittsmethode)

- **Kauf:** Bestand + Menge; Einstand + Kurswert (+ Gebühr, falls „Gebühren im Einstand“ aktiv).
- **Verkauf:** anteiliger Einstand = Ø-Einstand × Menge; realisiert = Erlös − anteiliger Einstand
  (− Gebühr, falls aktiv).
- **Dividende/Zinsen:** Ertrag netto = Betrag − Steuer − Gebühr. Beim PDF-Import ist der Betrag bereits die
  Gutschrift aufs Konto (nach ausländischer Quellensteuer); die Quellensteuer steht nur in der Notiz.
- **Ø-Kaufkurs** = Einstand / Bestand. **Ø nach Ausschüttungen** = (Einstand − Erträge netto) / Bestand.
- **Verkauf ohne erfassten Kauf:** Nur der gedeckte Anteil zählt als realisierter Gewinn; der Erlös der
  übrigen Stücke wird separat ausgewiesen (Hinweis „Käufe fehlen?“). Der Bestand wird nie negativ.
- **Fondsverschmelzung** (`src/lib/merge.ts`): Auslieferung des gesamten Bestands beim alten Fonds mit
  `toAssetId`, Einlieferung der neuen Stücke beim neuen Fonds mit `fromAssetId`. Die Berechnung
  (`computePositions`) rechnet zuerst den alten Fonds; dessen abgehender Einstand wird Einstand des neuen
  (unabhängig vom Betrag der Einlieferung, damit die Einstellung „Gebühren im Einstand“ stimmt). Kein realisierter
  Gewinn. Die Erträge des alten Fonds senken beim neuen weiter den Ø-Preis nach Ausschüttungen
  (`carriedIncome`), zählen im Gesamtergebnis aber nur einmal. Bis ein Kurs vorliegt, gilt der übernommene
  Einstand je Stück als Kurs.
- **Gesamtergebnis** = Kursgewinn + realisiert + Erträge − separate Kosten (Gebühren, Steuern).
  Das Ergebnis ist unabhängig davon, ob Gebühren im Einstand stecken.
- **Anleihen:** Menge = Nennwert, Kurs in Prozent (Faktor 0,01).
- **Gebührenerstattung je Jahr** = min(Maximalbetrag, Gebühren des Erstattungskontos im Jahr),
  sofern kein manueller Wert gesetzt ist. Fließt im Depot-Gesamtergebnis ein.
- **Krypto-Haltefrist:** FIFO-Lose; Anteil, dessen Kauf mehr als ein Jahr zurückliegt, wird als
  „steuerfrei“ angezeigt (Hinweis, keine Steuerberatung). Überträge ändern nur die Verteilung auf
  Konten/Wallets.

## Bekannte Grenzen

- Kapitalertragsteuer steht nicht in den HVB-Belegen (separat auf dem Kontoauszug) → bei Bedarf als
  Buchung „Steuer“ erfassen.
- Wertpapierkurse: onvista-Suche per ISIN, dann bester EUR-Kurs (Xetra, Tradegate, … ). Fonds ohne
  Börsenkurs bzw. ohne EUR-Notiz bleiben ohne Kurs und können manuell gepflegt werden.
- Trade-Republic-Wertpapiere werden beim Import noch übersprungen.

## Texterkennung (OCR) für alte PDFs

Ältere HVB-PDFs nutzen Type-3-Schriften ohne Unicode-Zuordnung; pdf.js liefert dann nur Steuerzeichen.
`looksGarbled()` erkennt das, worauf die erste Seite mit Faktor 4 (~300 dpi) gerendert und mit tesseract.js
(Deutsch) gelesen wird. Worker, Engine und Sprachdaten kopiert `scripts/copy-ocr.mjs` vor `dev`/`build` nach
`public/ocr` (nicht im Repo, nicht im Offline-Cache). `checkOcrRecord()` prüft die gelesenen Werte.
