"""Signal-Schlüssel je Unternehmen – Grundlage für Score, Gesprächseinstieg und Auswertung."""

LABELS = {
    "growth": "Anmeldewachstum",
    "opposition": "Einspruchsverfahren",
    "new_fields": "Neue Technikfelder",
    "competitor": "Wettbewerbsdruck",
    "visit": "Website-Besuch",
    "pricing": "Preisseite besucht",
    "form": "Webflow-Formular",
    "hiring": "Stellenanzeige IP",
    "upc": "UPC-Verfahren",
    "first_filer": "Erste EP-/PCT-Anmeldung",
    "inventors": "Erfinder:innen neu im Haus",
}


def keys(c: dict) -> list[str]:
    out = []
    prev, now = c["filings_prev_12m"], c["filings_12m"]
    if prev and now / prev >= 1.3:
        out.append("growth")
    if c["oppositions_12m"]:
        out.append("opposition")
    if c["new_tech_fields"] >= 2:
        out.append("new_fields")
    if c["competitor_filings_in_field"] >= 5:
        out.append("competitor")
    if c["website_visits_30d"]:
        out.append("visit")
    if c["visited_pricing"]:
        out.append("pricing")
    if c["webflow_form"]:
        out.append("form")
    if c["hiring_patent_roles"]:
        out.append("hiring")
    if c.get("upc_case"):
        out.append("upc")
    if c.get("first_ep_filing"):
        out.append("first_filer")
    if c.get("inventors_joined_12m"):
        out.append("inventors")
    return out
