"""Erzeugt demo/leads.json aus fiktiven Beispieldaten."""
import json
from pathlib import Path

from lead_engine import pipeline, sample_data

result = pipeline.run(sample_data.generate())
Path("demo/leads.json").write_text(json.dumps(result, ensure_ascii=False, indent=1))
print(json.dumps(result["funnel"]), json.dumps(result["excluded"], ensure_ascii=False))
for l in result["leads"][:8]:
    print(l["total"], l["name"], [p["name"] for p in l["personas"]], l["hubspot"]["status"], l["why_now"][:2])
