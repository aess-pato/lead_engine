"""Fiktive Beispieldaten für die Demo. Keine echten Unternehmen.

Später ersetzt durch: PATOffice-API (Anmeldungen), SalesViewer (Besuche),
Webflow (Formulare), HubSpot (Status/Kontakthistorie).
"""
import random

STEMS = ["Albrecht", "Brenner", "Dornfeld", "Eckhart", "Falkner", "Grünwald", "Hollmann", "Isenberg",
         "Jakobi", "Kranich", "Lorenzen", "Moosbach", "Nordhoff", "Ostermann", "Pfeiler", "Quandtner",
         "Rehbein", "Sandmeier", "Talheim", "Ulmenau", "Vogtland", "Wendorf", "Zeiler", "Achental",
         "Birkenfeld", "Corvinus", "Drachenstein", "Elmshorst", "Fichtel", "Gernrode", "Hagedorn",
         "Iselin", "Kaltenbach", "Lindeck", "Marbach", "Neuhaus", "Rautenberg", "Steinach", "Wallis",
         "Zollern", "Auental", "Bergstedt", "Holzer", "Rieder", "Sonnleitner", "Tobler", "Würth-Ammann"]
FIELDS = [("Antriebstechnik", "Maschinenbau"), ("Sensorik", "Elektrotechnik"), ("Medizintechnik", "Medizintechnik"),
          ("Hydraulik", "Maschinenbau"), ("Kunststofftechnik", "Chemie"), ("Optik", "Optik & Photonik"),
          ("Automation", "Automatisierung"), ("Batterietechnik", "Energie"), ("Verpackungsmaschinen", "Maschinenbau"),
          ("Laborgeräte", "Medizintechnik"), ("Fahrzeugtechnik", "Automotive"), ("Werkstofftechnik", "Chemie"),
          ("Lasertechnik", "Optik & Photonik"), ("Leistungselektronik", "Elektrotechnik")]
CITIES = [("Stuttgart", "DE"), ("München", "DE"), ("Nürnberg", "DE"), ("Karlsruhe", "DE"), ("Augsburg", "DE"),
          ("Dortmund", "DE"), ("Dresden", "DE"), ("Hannover", "DE"), ("Ulm", "DE"), ("Regensburg", "DE"),
          ("Linz", "AT"), ("Graz", "AT"), ("Wien", "AT"), ("St. Gallen", "CH"), ("Winterthur", "CH"),
          ("Basel", "CH"), ("Eindhoven", "NL"), ("Lyon", "FR")]
LEGAL = {"DE": ["GmbH", "AG", "GmbH & Co. KG"], "AT": ["GmbH", "AG"], "CH": ["AG"], "NL": ["B.V."], "FR": ["SAS"]}
FORMS = ["Demo angefragt", "Whitepaper „Patent-Monitoring im Mittelstand“", "Kontaktformular", "Webinar-Anmeldung"]
CHANNELS = ["LinkedIn", "Telefon", "E-Mail", "Messe"]
ROLES = ["Leitung Patente", "Head of R&D", "Geschäftsführung", "Produktmanagement", "Patentanwalt"]


def _company(rng: random.Random, i: int) -> dict:
    stem = STEMS[i % len(STEMS)]
    field, industry = rng.choice(FIELDS)
    city, country = rng.choice(CITIES)
    employees = rng.choice([180, 320, 450, 800, 1200, 2500, 4800, 9000])
    filings = max(2, int(rng.gauss(18, 12)))
    prev = max(1, int(filings / rng.choice([0.7, 0.9, 1.0, 1.1, 1.4, 1.6, 2.0])))
    return {
        "id": f"co-{i:03d}", "name": f"{stem} {field} {rng.choice(LEGAL[country])}",
        "segment": "industrie", "industry": industry, "city": city, "country": country,
        "employees": employees, "has_rnd": rng.random() > 0.1,
        "has_ip_dept": employees >= 1000 or rng.random() > 0.7,
        "filings_12m": filings, "filings_prev_12m": prev,
        "oppositions_12m": rng.choice([0, 0, 0, 1, 2, 3]),
        "new_tech_fields": rng.choice([0, 0, 1, 2, 3]),
        "competitor_filings_in_field": rng.choice([0, 1, 2, 3, 4, 6, 9, 14]),
        "represented_filings_12m": 0,
    }


def _lawfirm(rng: random.Random, i: int) -> dict:
    a, b = rng.sample(STEMS, 2)
    city, country = rng.choice(CITIES[:16])
    return {
        "id": f"kz-{i:03d}", "name": f"{a} {b} Patentanwälte PartG mbB" if country == "DE" else f"{a} & {b} Patentanwälte",
        "segment": "kanzlei", "industry": "Patentkanzlei", "city": city, "country": country,
        "employees": rng.choice([12, 25, 40, 70]), "has_rnd": False, "has_ip_dept": False,
        "filings_12m": 0, "filings_prev_12m": 0, "oppositions_12m": rng.choice([0, 4, 9, 15]),
        "new_tech_fields": 0, "competitor_filings_in_field": 0,
        "represented_filings_12m": rng.choice([60, 120, 180, 260, 340]),
    }


def _signals(rng: random.Random, c: dict) -> None:
    visits = rng.choice([0, 0, 0, 1, 2, 4, 7])
    c["website_visits_30d"] = visits
    c["visited_pricing"] = visits >= 2 and rng.random() > 0.5
    c["webflow_form"] = rng.choice(FORMS) if rng.random() > 0.85 else None
    c["hiring_patent_roles"] = c["segment"] == "industrie" and rng.random() > 0.8
    ind = c["segment"] == "industrie"
    # Erste EP-/PCT-Anmeldung (vorher nur national): eher kleinere Firmen ohne Patentabteilung
    c["first_ep_filing"] = rng.choice(["Sep. 2026", "Okt. 2026", "Nov. 2026"]) if (
        ind and not c["has_ip_dept"] and rng.random() > 0.65) else None
    # Erfinder, die zuvor für einen anderen Anmelder erfunden haben und jetzt hier auftauchen
    c["inventors_joined_12m"] = rng.choice([0, 0, 0, 0, 1, 2, 3]) if ind else 0
    # Verfahren vor dem Einheitlichen Patentgericht (UPC), öffentlich einsehbar
    r = rng.random()
    c["upc_case"] = ({"role": rng.choice(["beklagt", "klagend"]), "since": rng.choice(["Okt. 2026", "Nov. 2026", "Dez. 2026"])}
                     if ind and r > 0.9 else None)


def _hubspot(rng: random.Random, c: dict) -> None:
    r = rng.random()
    if r < 0.06:
        c["hubspot"] = {"status": "kunde"}
    elif r < 0.11:
        c["hubspot"] = {"status": "offener_deal"}
    elif r < 0.40:
        days = rng.choice([12, 35, 64, 120, 200, 310])
        c["hubspot"] = {"status": "kontaktiert", "channel": rng.choice(CHANNELS), "days_ago": days,
                        "role": rng.choice(ROLES[:4] if c["segment"] == "industrie" else ROLES[4:])}
    elif r < 0.52:
        c["hubspot"] = {"status": "bekannt"}
    else:
        c["hubspot"] = {"status": "neu"}


def generate(seed: int = 7, companies: int = 46, lawfirms: int = 8) -> list[dict]:
    rng = random.Random(seed)
    out = [_company(rng, i) for i in range(companies)] + [_lawfirm(rng, i) for i in range(lawfirms)]
    for c in out:
        _signals(rng, c)
        _hubspot(rng, c)
        if c["webflow_form"] or c["website_visits_30d"]:
            c.setdefault("sources", [])
    for c in out:
        slug = c["name"].split(" ")[0].lower().replace("ü", "ue").replace("ä", "ae").replace("ö", "oe")
        c["domain"] = f"{slug}-beispiel.example"  # fiktiv, reservierte Beispiel-Domain
        src = ["PATOffice"]
        if c["website_visits_30d"]:
            src.append("SalesViewer")
        if c["webflow_form"]:
            src.append("Webflow")
        if c["hubspot"]["status"] != "neu":
            src.append("HubSpot")
        c["sources"] = src
    return out


def previous_week(companies: list[dict], seed: int = 99) -> list[dict]:
    """Simuliert den Stand der Vorwoche: einige Firmen fehlen noch, einige Signale gab es noch nicht."""
    import copy
    rng = random.Random(seed)
    out = []
    for c in companies:
        if rng.random() < 0.15:
            continue  # erst diese Woche aufgetaucht
        c = copy.deepcopy(c)
        if c["website_visits_30d"] and rng.random() < 0.5:
            c["website_visits_30d"], c["visited_pricing"] = 0, False
        if c["webflow_form"] and rng.random() < 0.6:
            c["webflow_form"] = None
        if c["upc_case"] and rng.random() < 0.6:
            c["upc_case"] = None
        if c["inventors_joined_12m"] and rng.random() < 0.4:
            c["inventors_joined_12m"] -= 1
        if c["first_ep_filing"] and rng.random() < 0.4:
            c["first_ep_filing"] = None
        if c["filings_12m"] > 4 and rng.random() < 0.3:
            c["filings_12m"] -= rng.randint(2, 5)
        out.append(c)
    for c in out:
        c["sources"] = [s for s in c["sources"] if s != "Webflow" or c["webflow_form"]]
    return out
