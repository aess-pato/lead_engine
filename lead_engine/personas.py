"""Die sechs Personas und ihre Suchtitel für Sales Navigator."""

PERSONAS = {
    "ip": {
        "name": "IP",
        "titles": ["Patentabteilung", "Leiter Patente", "IP Manager", "Patentingenieur"],
        "landingpage": "/ip",
    },
    "rnd": {
        "name": "R&D",
        "titles": ["Head of R&D", "Leiter Entwicklung", "F&E Leiter"],
        "landingpage": "/forschung-entwicklung",
    },
    "product": {
        "name": "Produkt & Portfolio",
        "titles": ["Produktmanagement", "Portfolio Manager", "Head of Product"],
        "landingpage": "/produkt-portfolio",
    },
    "strategy": {
        "name": "Strategie/Innovation",
        "titles": ["Head of Innovation", "Technologiescouting", "Strategie"],
        "landingpage": "/strategie-innovation",
    },
    "clevel": {
        "name": "C-Level",
        "titles": ["CEO", "CTO", "Geschäftsführer"],
        "landingpage": "/geschaeftsfuehrung",
    },
    "lawfirm": {
        "name": "Kanzleien",
        "titles": ["Patentanwalt", "Partner"],
        "landingpage": "/kanzleien",
    },
}


def assign_personas(c: dict) -> list[str]:
    """Wählt die 1–2 wichtigsten Personas für ein Unternehmen."""
    if c["segment"] == "kanzlei":
        return ["lawfirm"]
    picks: list[str] = []
    if c["has_ip_dept"]:
        picks.append("ip")
    elif c["employees"] < 1000:
        picks.append("clevel")
    if c["competitor_filings_in_field"] >= 8:
        picks.append("product")
    elif c["new_tech_fields"] >= 2:
        picks.append("strategy")
    else:
        picks.append("rnd")
    return picks[:2]
