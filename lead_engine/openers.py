"""Persona-passende Gesprächseinstiege für E-Mail und Telefon.

{anrede} wird in der App mit dem Namen aus Sales Navigator gefüllt
("Guten Tag Frau Berger" bzw. "Guten Tag"). Vorlagen sind bewusst kurz:
ein konkreter Anlass, ein Nutzen, eine Frage.
"""
from .signals import keys

# Persona → (Nutzenversprechen, Frage im Telefonat, typischer Einwand + Antwort)
ANGLE = {
    "ip": ("Mit PATOffice sehen Sie neue Anmeldungen und Einsprüche in Ihren Feldern, bevor sie zum Problem werden – ohne manuelle Recherche.",
           "Wie behalten Sie aktuell neue Anmeldungen Ihrer Wettbewerber im Blick?",
           ("Wir haben schon eine Recherche-Datenbank.",
            "Verstehe. PATOffice ersetzt die Datenbank nicht, sondern sagt Ihnen jeden Morgen, was sich in Ihren Feldern geändert hat.")),
    "rnd": ("Mit PATOffice sehen Ihre Entwicklungsteams vor Projektstart, wo das Feld schon belegt ist und wo Freiraum bleibt.",
            "Wie prüfen Sie heute, ob eine neue Entwicklungsrichtung schon von anderen besetzt ist?",
            ("Das macht bei uns die Patentabteilung.",
             "Genau – PATOffice bringt deren Ergebnisse direkt zu den Entwicklungsteams, ohne Umweg über Anfragen.")),
    "product": ("Mit PATOffice merken Sie, wenn Wettbewerber in Ihrem Produktfeld anmelden – und können früh in der Roadmap reagieren.",
                "Woran merken Sie heute, dass ein Wettbewerber in Ihr Produktfeld drängt?",
                ("Das sehen wir am Markt.",
                 "Am Markt sehen Sie es nach Jahren, in den Anmeldungen nach Monaten – das ist der Vorsprung.")),
    "strategy": ("Mit PATOffice bewerten Sie Technologiefelder früh: wer wo anmeldet und wo neue Cluster entstehen.",
                 "Wie identifizieren Sie heute neue Technologiefelder, bevor sie im Markt sichtbar sind?",
                 ("Dafür nutzen wir Marktstudien.",
                  "Patentdaten sind 18 Monate früher als jede Marktstudie – als Ergänzung, nicht als Ersatz.")),
    "clevel": ("Mit PATOffice wissen Sie, was Ihre Wettbewerber entwickeln – auch ohne eigene Patentabteilung.",
               "Wer kümmert sich bei Ihnen heute darum, was Wettbewerber anmelden?",
               ("Dafür haben wir keine Kapazität.",
                "Genau dafür ist es gebaut: PATOffice übernimmt die Beobachtung, Sie bekommen nur das Relevante.")),
    "lawfirm": ("Mit PATOffice betreuen Sie das Monitoring jedes Mandanten in einem eigenen Bereich – als zusätzlicher Service Ihrer Kanzlei.",
                "Wie bieten Sie Ihren Mandanten heute Überwachung an – manuell oder mit einem Tool?",
                ("Das machen wir mit unseren eigenen Recherchen.",
                 "Dann spart PATOffice Ihnen die Routine und Sie können das Monitoring als festen Service abrechnen.")),
}


def _hook(c: dict) -> tuple[str, str]:
    """Stärkster konkreter Anlass als (E-Mail-Satz, Betreff)."""
    k = keys(c)
    prev, now = c["filings_prev_12m"], c["filings_12m"]
    if "form" in k:
        f = c["webflow_form"]
        text = ("Sie haben kürzlich auf unserer Website eine Demo angefragt." if f.startswith("Demo")
                else f"Sie haben kürzlich unser {f} heruntergeladen." if f.startswith("Whitepaper")
                else "Sie haben sich kürzlich für unser Webinar angemeldet." if f.startswith("Webinar")
                else "Sie haben uns kürzlich über das Kontaktformular geschrieben.")
        return (text + " Danke dafür!", "Ihre Anfrage bei PATOffice")
    if "upc" in k:
        u = c["upc_case"]
        return (("Sie sind seit " + u["since"] + " in ein Verfahren vor dem Einheitlichen Patentgericht eingebunden. "
                 "In so einer Phase zählt jede Information über das Feld der Gegenseite.") if u["role"] == "beklagt"
                else ("Sie setzen seit " + u["since"] + " Ihre Patente vor dem Einheitlichen Patentgericht durch. "
                      "Da lohnt es sich, Nachahmer im Feld früh zu sehen."),
                "Ihr Verfahren vor dem UPC")
    if "first_filer" in k:
        return (f"{c['name']} hat im {c['first_ep_filing']} zum ersten Mal europäisch angemeldet – "
                "damit stehen Sie jetzt im Blickfeld internationaler Wettbewerber.",
                "Ihre erste europäische Anmeldung")
    if c["segment"] == "kanzlei":
        return (f"Ihre Kanzlei vertritt im letzten Jahr rund {c['represented_filings_12m']} Anmeldungen – "
                "da steckt viel Überwachungsarbeit für Ihre Mandanten drin.",
                "Monitoring als Service für Ihre Mandanten")
    if "growth" in k:
        return (f"{c['name']} hat die Patentanmeldungen in den letzten zwölf Monaten von {prev} auf {now} gesteigert – "
                "das ist ein deutliches Signal.", f"{now} Anmeldungen in zwölf Monaten")
    if "competitor" in k:
        return (f"In Ihrem Produktfeld sind zuletzt {c['competitor_filings_in_field']} neue Anmeldungen von Wettbewerbern "
                "erschienen.", "Neue Anmeldungen in Ihrem Produktfeld")
    if "opposition" in k:
        return (f"Sie waren zuletzt an {c['oppositions_12m']} Einspruchsverfahren beteiligt.",
                "Einsprüche früher kommen sehen")
    if "new_fields" in k:
        return (f"{c['name']} meldet seit diesem Jahr in {c['new_tech_fields']} neuen Technikfeldern an.",
                "Ihre neuen Technikfelder")
    if "inventors" in k:
        n = c["inventors_joined_12m"]
        return (f"Bei {c['name']} tauchen seit Kurzem {n} Erfinder:in{'nen' if n > 1 else ''} auf, die vorher für andere "
                "Unternehmen angemeldet haben – das sieht nach Ausbau der Entwicklung aus.",
                "Ihr wachsendes Entwicklungsteam")
    if "hiring" in k:
        return ("Sie suchen gerade Verstärkung im Patentbereich.", "Ihre Ausschreibung im Patentbereich")
    return (f"{c['name']} meldet jährlich rund {now} Patente an.", f"Patent-Monitoring für {c['name']}")


def build(c: dict, persona: str) -> dict:
    value, question, (objection, answer) = ANGLE[persona]
    hook, subject = _hook(c)
    email = (f"{{anrede}},\n\n{hook} {value}\n\n"
             f"{question} Wenn es passt, zeige ich Ihnen in 20 Minuten, wie das für {c['name']} aussehen würde – "
             "an Ihren eigenen Technikfeldern.\n\nViele Grüße")
    phone = [
        ("Einstieg", f"{{anrede}}, hier ist … von PATOffice aus München. Kurz zum Anlass meines Anrufs: {hook}"),
        ("Frage", question),
        ("Nutzen", value),
        ("Termin", "Darf ich Ihnen das in 20 Minuten an Ihren eigenen Feldern zeigen – passt Ihnen eher Dienstag oder Donnerstag?"),
        ("Einwand", f"„{objection}“ – {answer}"),
    ]
    return {"subject": subject, "email": email, "phone": phone}
