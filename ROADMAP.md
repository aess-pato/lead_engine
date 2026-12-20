# Roadmap lead_engine

## Erledigt (Prototyp, fiktive Daten)
- Pipeline: ICP-Filter, Score (Passung + Timing), Personas, Sales-Navigator-Links
- Gesprächseinstiege je Persona für E-Mail und Telefon, optional mit Claude personalisiert
- „Was ist neu“: Vergleich mit dem Vorlauf
- App: Leads, Funnel, Meine Aufgaben, Auswertung; Status, Kommentare, Veto, Aufgaben
- Rückkopplung: Kanal, Persona, Grund je Status → Auswertung und einfache Attribution

## Als Nächstes
1. PATOffice-API anbinden (echte Anmelderdaten statt `sample_data.py`), Cloud-Umgebung `lead_engine` anlegen
2. HubSpot-Connector verbinden → Einträge mit „HubSpot ausstehend“ als Aktivität nach HubSpot schreiben
   - Firmen mit Eigenschaft „Lead-Engine-Segment“ anlegen → dynamische HubSpot-Liste → automatische LinkedIn-Zielgruppe (ersetzt den monatlichen CSV-Export)
   - Echte Quellen für UPC-Verfahren, erste EP-/PCT-Anmeldungen und Erfinderwechsel (PATOffice-API / EPA-Daten)
3. SalesViewer und Webflow-Formulare als echte Signalquellen

## ⭐ Am Ende: Umbau zur Account Journey (Wunsch von Lexxi – unbedingt daran erinnern!)
Ziel: ein schlankes eigenes Attribution-Modell, ähnlich Dreamdata, nur einfacher.
- Gemeinsamer Schlüssel pro Unternehmen: die Domain
- Alle Touchpoints an diesen Schlüssel hängen: SalesViewer-Besuche, Webflow-Formulare, LinkedIn,
  Streamyard/Events, Free Trials, Zahlungen, Sales-Touchpoints aus der Lead Engine, Deals aus HubSpot
- Marketing Cockpit (Artifact „PATOffice Marketing Cockpit“) und Lead Engine teilen diese Journey:
  das Cockpit zeigt dann, welcher Kanal zu Umsatz geführt hat
