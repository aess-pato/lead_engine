"""Score = ICP-Passung (0–50) + Aktualität/Signale (0–50)."""

DACH = {"DE", "AT", "CH"}


def fit_score(c: dict) -> int:
    if c["country"] not in DACH:
        return 0
    if c["segment"] == "kanzlei":
        return min(50, 20 + c["represented_filings_12m"] // 10)
    s = 10  # DACH
    s += 10 if c["has_rnd"] else 0
    s += 10 if 250 <= c["employees"] <= 10000 else 5
    s += min(20, c["filings_12m"])  # 1 Punkt pro Anmeldung, max 20
    return min(50, s)


def timing_score(c: dict) -> tuple[int, list[str]]:
    """Gibt Score und die Begründungen ('Warum jetzt') zurück."""
    s, why = 0, []
    # Interesse auf der eigenen Website zuerst: das stärkste Kaufsignal
    if c["webflow_form"]:
        s += 20
        why.append(f"Webflow-Formular: {c['webflow_form']}")
    if c["website_visits_30d"]:
        s += 10 + (8 if c["visited_pricing"] else 0)
        why.append(f"{c['website_visits_30d']} Website-Besuch{'' if c['website_visits_30d'] == 1 else 'e'} in 30 Tagen"
                   + (", u. a. Preisseite" if c["visited_pricing"] else ""))
    upc = c.get("upc_case")
    if upc:
        s += 15
        why.append(f"UPC-Verfahren seit {upc['since']} ({'beklagt' if upc['role'] == 'beklagt' else 'klagt selbst'})")
    if c.get("first_ep_filing"):
        s += 10
        why.append(f"Erste europäische Anmeldung (EP/PCT) im {c['first_ep_filing']} – bisher nur national")
    inv = c.get("inventors_joined_12m", 0)
    if inv:
        s += 8
        why.append(f"{inv} Erfinder:in{'nen' if inv > 1 else ''} neu im Haus, zuvor bei anderen Anmeldern")
    prev, now = c["filings_prev_12m"], c["filings_12m"]
    if prev and now / prev >= 1.3:
        s += 12
        why.append(f"Anmeldungen +{round((now / prev - 1) * 100)} % ggü. Vorjahr ({prev} → {now})")
    if c["oppositions_12m"]:
        s += 8
        why.append(f"{c['oppositions_12m']} Einspruchsverfahren in 12 Monaten")
    if c["new_tech_fields"] >= 2:
        s += 6
        why.append(f"{c['new_tech_fields']} neue Technikfelder (CPC) seit 2025")
    if c["competitor_filings_in_field"] >= 5:
        s += 6
        why.append(f"Wettbewerber mit {c['competitor_filings_in_field']} neuen Anmeldungen im eigenen Produktfeld")
    if c["hiring_patent_roles"]:
        s += 6
        why.append("Stellenanzeige für Patent-/IP-Rolle")
    return min(50, s), why


def score(c: dict) -> dict:
    f = fit_score(c)
    t, why = timing_score(c)
    return {"fit": f, "timing": t, "total": f + t, "why_now": why}
