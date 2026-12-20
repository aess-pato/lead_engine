"""Pipeline: Firmen finden → Signale → HubSpot-Abgleich → Score & Persona → Liste."""
from .personas import PERSONAS, assign_personas
from .salesnav import search_url
from .openers import build as opener
from .scoring import DACH, score
from .signals import keys as signal_keys

MIN_FILINGS = 10           # ICP: mind. 10 Patentanmeldungen pro Jahr
RECONTACT_AFTER_DAYS = 90  # vorher nicht erneut ansprechen


def run(companies: list[dict]) -> dict:
    funnel = {"gefunden": len(companies)}
    icp = [c for c in companies if c["country"] in DACH and
           (c["segment"] == "kanzlei" or (c["filings_12m"] >= MIN_FILINGS and c["has_rnd"]))]
    funnel["icp"] = len(icp)

    leads, excluded = [], {"kunde": 0, "offener_deal": 0, "kürzlich kontaktiert": 0}
    for c in icp:
        hs = c["hubspot"]
        if hs["status"] in ("kunde", "offener_deal"):
            excluded[hs["status"]] += 1
            continue
        if hs["status"] == "kontaktiert" and hs["days_ago"] < RECONTACT_AFTER_DAYS:
            excluded["kürzlich kontaktiert"] += 1
            continue
        s = score(c)
        personas = assign_personas(c)
        leads.append({
            **{k: c[k] for k in ("id", "name", "segment", "industry", "city", "country", "employees",
                                 "filings_12m", "filings_prev_12m", "sources", "hubspot")},
            **s,
            "personas": [{"key": p, "name": PERSONAS[p]["name"], "landingpage": PERSONAS[p]["landingpage"],
                          "salesnav": search_url(c["name"], p), "opener": opener(c, p)} for p in personas],
            "signals": signal_keys(c),
            "intent": {"visits": c["website_visits_30d"], "pricing": c["visited_pricing"], "form": c["webflow_form"]},
            "domain": c.get("domain", ""),
        })
    funnel["nach_abgleich"] = len(leads)
    leads.sort(key=lambda l: -l["total"])
    funnel["heiss"] = sum(l["total"] >= 70 for l in leads)
    return {"funnel": funnel, "excluded": excluded, "leads": leads}


def diff(prev: dict, cur: dict) -> dict:
    """Markiert, was seit dem letzten Lauf neu ist: neue Firmen, Score-Sprünge, neue Signale."""
    before = {l["id"]: l for l in prev["leads"]}
    new = 0
    for l in cur["leads"]:
        p = before.get(l["id"])
        if not p:
            l["change"] = {"new": True}
            new += 1
            continue
        added = [w for w in l["why_now"] if w not in p["why_now"]]
        delta = l["total"] - p["total"]
        if delta or added:
            l["change"] = {"delta": delta, "added": added}
    cur["funnel"]["neu"] = new
    cur["funnel"]["gestiegen"] = sum(1 for l in cur["leads"] if l.get("change", {}).get("delta", 0) >= 10)
    return cur
