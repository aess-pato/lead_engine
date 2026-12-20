# lead_engine

Findet Unternehmen, die zum PATOffice-ICP passen, bewertet sie und ordnet Personas zu.

Pipeline: Firmen finden (PATOffice-Daten) → Signale (SalesViewer, Webflow, Stellenanzeigen)
→ HubSpot-Abgleich → Score (Passung 0–50 + Timing 0–50) und 1–2 Personas mit Sales-Navigator-Suchlink.

## Demo (fiktive Beispieldaten)

```bash
python3 run_demo.py        # schreibt demo/leads.json
python3 -m http.server -d demo 8000
```

## Module
- `lead_engine/sample_data.py` – fiktive Daten; wird durch echte Quellen ersetzt
- `lead_engine/scoring.py` – Score und „Warum jetzt“-Begründungen
- `lead_engine/personas.py` – sechs Personas, Zuordnungsregeln, Landingpages
- `lead_engine/salesnav.py` – Sales-Navigator-Suchlinks
- `lead_engine/pipeline.py` – ICP-Filter, HubSpot-Ausschlüsse, Sortierung

Keine echten Lead-Daten ins Repo committen (DSGVO).
