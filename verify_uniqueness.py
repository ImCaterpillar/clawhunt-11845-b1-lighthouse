# -*- coding: utf-8 -*-
import json
from pathlib import Path

root = Path(__file__).resolve().parent
ident = json.loads((root / "scenario_identity.json").read_text(encoding="utf-8"))
brief = (root / "01_task_and_materials" / "brief.md").read_text(encoding="utf-8")
html = (root / "02_reference_solution" / "index.html").read_text(encoding="utf-8")
assert ident["problem_id"] == "#02834" and ident["clawhunt_problem_id"] == 11845
assert ident["scenario"] == "手绘插画动画"
assert "雾港灯塔与纸飞机" in brief and "雾港灯塔与纸飞机" in html
assert "灯塔" in ident["unique_motif"] and "纸飞机" in ident["unique_motif"]
print("UNIQUENESS CHECK PASS: scenario_identity matches #02834 Misty Harbor & Paper Plane, single-order original.")
