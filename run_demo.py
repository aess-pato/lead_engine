"""Erzeugt demo/leads.json aus fiktiven Beispieldaten (inkl. Vergleich zur Vorwoche)."""
import json
from pathlib import Path

from lead_engine import pipeline, sample_data

companies = sample_data.generate()
prev = pipeline.run(sample_data.previous_week(companies))
result = pipeline.diff(prev, pipeline.run(companies))
Path("demo/leads.json").write_text(json.dumps(result, ensure_ascii=False, indent=1))
print(json.dumps(result["funnel"]))
l = result["leads"][0]
print(l["name"], l.get("change"), l["signals"])
print(l["personas"][0]["opener"]["email"])
for k, v in l["personas"][0]["opener"]["phone"]:
    print(" ", k, "–", v)
