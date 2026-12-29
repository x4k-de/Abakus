# Mobile Ansicht: Entwurf

Grundlage: Skill `mobile-taste` (Gestaltungsregeln, nicht die React-Native-Vorlagen) und die Vorgaben in `CLAUDE.md`,
die bei Widerspruch gelten. Code: `src/mobile/`. Bei Änderungen an der mobilen Ansicht hier nachziehen.

**App Read:** private Finanzauswertung für eine Person, ruhig und hochwertig, dunkle Glas-Karte.
iPhone (PWA) zuerst, breite Bildschirme behalten die klassische Ansicht. Daten lokal; Netz nur für Kurse.

**Regler:** Ausdruck 7 · Bewegung 3 · Dichte 5

## Navigation

```
Reiter (4): Depot · Krypto · Buchungen · Auswertung
#depot, #krypto        → #depot/<Position>            Seite
#buchungen             → #buchungen/import            Seite
#auswertung
#depot/mehr            Einstellungen (Zahnrad oben)   Seite
Sheets: Buchung, Kurs eintragen, Position verwalten
Alte Adressen #import und #mehr funktionieren weiter.
Zurück: Zurück-Knopf, Wischen und Browser-Verlauf tun dasselbe.
```

| Klassisch | Mobil | Warum |
|---|---|---|
| Reiter Import | Knopf bei Buchungen | Aufgabe, kein Ort, den man oft besucht |
| Reiter Mehr | Zahnrad im Depot | selten gebraucht |
| Kennzahlen vor den Positionen | Positionen direkt unter dem Depotwert | ohne Scrollen sichtbar |
| Jahrestabelle mit 7 Spalten | Reiter Auswertung, ein Jahr antippen | kein seitliches Scrollen |
| Position als Sheet | eigene Seite | Zurück-Wischen, voller Platz |

## Regeln

- Ein Blickfang je Seite: Depotwert (Depot), Kursleiste (Position), Gesamtergebnis (Auswertung).
- **Glas-Karte nach Martins Vorlage** (Feedback 29.12.2026): oben matter Schiefer mit Höhenlinien, eine Leuchtnaht, deren
  Licht seitlich über die Karte austritt, darunter Milchglas mit matten Formen und heller Schnittkante. Radius 18.
  Genau eine Leuchtnaht je Seite.
- **Kacheln** (`.m-pane`) für Listen und Werte: dasselbe Material ohne Naht, helle Schnittkante unten.
- Der Hauptbetrag ist groß, aber ruhig: mittlerer Schnitt, kein Leuchten (Feedback 29.12.2026). Er passt sich Stellenzahl und Kartenbreite an (`BigMoney`), Cent-Beträge sind kleiner und leichter.
- Grün und Rot nur für Gewinn und Verlust. Käufe sind neutral, denn ein Sparplan ist kein Verlust.
- Seitenrand 16, Berührungsflächen ab 44 px, Tab-Leiste fest am Rand, Safe Areas über `env()`.
- Bewegung: Seite schiebt sich ein, Druckrückmeldung. Bei „Bewegung reduzieren“ entfällt sie.

## Abweichungen vom Skill

- Eigene Tab-Leiste und Glas-Effekt statt nativer Elemente, weil Martin dieses Design so wünscht.
- Nur dunkles Design. Eigene Linien-Icons wie in der übrigen App.

## Noch auf echtem iPhone zu prüfen

Tastatur in Formularen, Zurück-Wischen in der installierten App, große Systemschrift, Flüssigkeit beim Scrollen.
