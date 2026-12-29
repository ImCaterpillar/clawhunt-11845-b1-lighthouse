# -*- coding: utf-8 -*-
"""Automated B1 rubric scorer: launches local HTTP server + real Playwright Chromium,
performs real interactions, saves fresh 1280x800 PNG evidence and clean_verify.log."""
import functools
import http.server
import json
import socketserver
import threading
import time
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SOL = ROOT / "02_reference_solution"
EVID = ROOT / "evidence"
EVID.mkdir(exist_ok=True)
PORT = 0


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def main():
    rubric = json.loads((ROOT / "03_acceptance_rubric" / "rubric.json").read_text(encoding="utf-8"))
    results = {}
    console_errors = []
    page_errors = []
    notes = []

    handler = functools.partial(QuietHandler, directory=str(SOL))
    socketserver.TCPServer.allow_reuse_address = True
    srv = socketserver.TCPServer(("127.0.0.1", PORT), handler)
    port = srv.server_address[1]
    threading.Thread(target=srv.serve_forever, daemon=True).start()

    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page(viewport={"width": 1280, "height": 800}, device_scale_factor=1)
        page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: page_errors.append(str(e)))
        page.goto(f"http://127.0.0.1:{port}/index.html", wait_until="networkidle")
        page.wait_for_timeout(500)

        # 01 home panorama
        page.screenshot(path=str(EVID / "01_home_dawn.png"), full_page=False)

        # V01-V05 static/DOM checks
        node_count = page.locator("#storySvg *").count()
        results["V01"] = node_count >= 180
        results["V02"] = page.locator("#roughInk feTurbulence").count() == 1 and page.locator("#roughInk feDisplacementMap").count() == 1
        results["V03"] = page.locator("pattern#hatch, pattern#seaHatch").count() >= 2 and page.locator("filter#paperGrain").count() == 1
        ids = ["lighthouseHit", "planeGroup", "whaleGroup", "boatGroup", "wavesLayer", "grassLayer"]
        results["V04"] = all(page.locator(f"#{i}").count() == 1 for i in ids)
        plen = page.evaluate("document.getElementById('flightPath').getTotalLength()")
        results["V05"] = plen > 1200 and page.locator("#flightPath").get_attribute("stroke-dasharray") is not None

        # V06 palette dusk
        page.click('[data-palette="dusk"]')
        page.wait_for_timeout(200)
        results["V06"] = page.get_attribute("#skyStop1", "stop-color").lower() == "#f3b39b"
        page.screenshot(path=str(EVID / "02_dusk_palette.png"), full_page=False)

        # V07 night palette
        page.click('[data-palette="night"]')
        page.wait_for_timeout(200)
        results["V07"] = float(page.get_attribute("#starsLayer", "opacity")) >= 0.9
        page.screenshot(path=str(EVID / "03_night_beam.png"), full_page=False)
        page.click('[data-palette="dawn"]')

        # V08 viewport overflow
        metrics = page.evaluate("({sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, r: document.getElementById('storySvg').getBoundingClientRect().toJSON()})")
        results["V08"] = metrics["sw"] <= metrics["cw"] + 1 and metrics["r"]["bottom"] <= 800

        # F01-F03 play/pause/restart
        page.click("#playBtn")
        results["F01"] = page.evaluate("window.__story.state.playing") is False
        page.click("#playBtn")
        results["F02"] = page.evaluate("window.__story.state.playing") is True
        page.evaluate("window.__story.state.playing = false; window.__story.seek(9.5)")
        page.click("#restartBtn")
        results["F03"] = page.evaluate("window.__story.state.t") == 0

        # F04 scrubber
        page.locator("#scrubber").evaluate("el => { el.value = 13; el.dispatchEvent(new Event('input', {bubbles:true})); }")
        results["F04"] = "第三幕" in page.inner_text("#sceneBadge")

        # F05 scene button 4
        page.click('.scene-btn[data-scene="3"]')
        results["F05"] = page.evaluate("window.__story.state.t") >= 18 and "第四幕" in page.inner_text("#sceneBadge")

        # F06 speed
        page.select_option("#speedSelect", "2")
        results["F06"] = page.evaluate("window.__story.state.speed") == 2
        page.select_option("#speedSelect", "1")

        # F07 wind
        page.locator("#windSlider").evaluate("el => { el.value = 8; el.dispatchEvent(new Event('input', {bubbles:true})); }")
        results["F07"] = page.evaluate("window.__story.state.wind") == 8 and "8" in page.inner_text("#windReadout")

        # F08 wobble
        page.locator("#wobbleSlider").evaluate("el => { el.value = 6; el.dispatchEvent(new Event('input', {bubbles:true})); }")
        scale_val = page.evaluate("document.querySelector('#roughInk feDisplacementMap').getAttribute('scale')")
        results["F08"] = abs(float(scale_val) - 6.0) < 0.01

        # F09 click lighthouse hit area
        before_beam = page.evaluate("window.__story.state.beamOn")
        page.click("#lighthouseHit", force=True)
        after_beam = page.evaluate("window.__story.state.beamOn")
        results["F09"] = before_beam != after_beam
        page.click("#lighthouseHit", force=True)

        # F10 trail toggle
        page.uncheck("#trailToggle")
        op0 = page.locator("#planeTrail circle").first.get_attribute("opacity")
        results["F10"] = float(op0) == 0
        page.check("#trailToggle")
        page.screenshot(path=str(EVID / "04_interactive_highwind.png"), full_page=False)

        # Q01-Q02 plane motion & periodicity
        p2 = page.evaluate("window.__story.seek(2) || document.getElementById('planeGroup').getAttribute('transform')")
        p5 = page.evaluate("window.__story.seek(5) || document.getElementById('planeGroup').getAttribute('transform')")
        p14 = page.evaluate("window.__story.seek(14) || document.getElementById('planeGroup').getAttribute('transform')")
        def xy(s):
            nums = s.split("translate(")[1].split(")")[0].split()
            return float(nums[0]), float(nums[1])
        x2, y2 = xy(p2); x5, y5 = xy(p5); x14, y14 = xy(p14)
        results["Q01"] = ((x5 - x2) ** 2 + (y5 - y2) ** 2) ** 0.5 > 40
        results["Q02"] = ((x14 - x2) ** 2 + (y14 - y2) ** 2) ** 0.5 < 2.0

        # Q03 whale
        w1 = page.evaluate("window.__story.seek(1) || document.getElementById('whaleGroup').getAttribute('transform')")
        w6 = page.evaluate("window.__story.seek(6) || document.getElementById('whaleGroup').getAttribute('transform')")
        wy1 = float(w1.split("translate(330 ")[1].split(")")[0])
        wy6 = float(w6.split("translate(330 ")[1].split(")")[0])
        results["Q03"] = wy1 < wy6 - 5

        # Q04 waves morph
        wd1 = page.evaluate("window.__story.seek(0.5) || document.querySelector('#wavesLayer path').getAttribute('d')")
        wd2 = page.evaluate("window.__story.seek(2.0) || document.querySelector('#wavesLayer path').getAttribute('d')")
        results["Q04"] = wd1 != wd2

        # Q05 clean run
        page.evaluate("window.__story.seek(3.2)")
        page.evaluate("window.__story.state.playing = true")
        t0_fps = page.inner_text("#fpsReadout")
        page.wait_for_timeout(1500)
        t1_fps = page.inner_text("#fpsReadout")
        results["Q05"] = len(console_errors) == 0 and len(page_errors) == 0 and "FPS" in t1_fps and t0_fps != t1_fps
        page.screenshot(path=str(EVID / "05_live_timeline.png"), full_page=False)

        browser.close()
    srv.shutdown()

    # Q06 package integrity + uniqueness
    required = [
        ROOT / "01_task_and_materials" / "brief.md",
        ROOT / "02_reference_solution" / "index.html",
        ROOT / "02_reference_solution" / "app.js",
        ROOT / "03_acceptance_rubric" / "rubric.json",
        ROOT / "04_source_and_license" / "PROVENANCE_AND_LICENSE.md",
        ROOT / "scenario_identity.json",
    ]
    ident = json.loads((ROOT / "scenario_identity.json").read_text(encoding="utf-8"))
    results["Q06"] = all(p.exists() for p in required) and ident["problem_id"] == "#02834" and ident["clawhunt_problem_id"] == 11845

    ordered = []
    lines = ["ClawHunt #11845 B1 Visual Coding Rubric Verification", f"UTC-like local run: {time.strftime('%Y-%m-%d %H:%M:%S')}", ""]
    passed = 0
    for c in rubric["criteria"]:
        ok = bool(results.get(c["id"], False))
        passed += 1 if ok else 0
        lines.append(f"{c['id']} [{c['category']}] {'True' if ok else 'False'} - {c['desc']}")
        ordered.append({"id": c["id"], "ok": ok, "desc": c["desc"]})
    lines += ["", f"Console errors: {len(console_errors)} {console_errors}", f"Page errors: {len(page_errors)} {page_errors}",
              f"SVG node count: {node_count}", f"Flight path length: {plen:.2f}px",
              f"TOTAL: {passed}/{len(rubric['criteria'])} passed",
              f"ALL_TRUE: {passed == len(rubric['criteria']) and not console_errors and not page_errors}"]
    (EVID / "clean_verify.log").write_text("\n".join(lines) + "\n", encoding="utf-8")
    (EVID / "rubric_results.json").write_text(json.dumps({"passed": passed, "total": len(rubric["criteria"]), "results": ordered, "console_errors": console_errors}, ensure_ascii=False, indent=2), encoding="utf-8")
    print("\n".join(lines))
    return 0 if passed == len(rubric["criteria"]) and not console_errors and not page_errors else 1


if __name__ == "__main__":
    raise SystemExit(main())
