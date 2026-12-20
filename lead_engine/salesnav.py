"""Baut Sales-Navigator-Suchlinks (kein Scraping, nur ein vorbereiteter Suchlink)."""
from urllib.parse import quote

from .personas import PERSONAS


def search_url(company: str, persona: str) -> str:
    titles = " OR ".join(f'"{t}"' for t in PERSONAS[persona]["titles"])
    keywords = f'"{company}" AND ({titles})'
    return "https://www.linkedin.com/sales/search/people?keywords=" + quote(keywords)
