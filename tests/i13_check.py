"""Davis Knoll (knolldavis): validation case I13 (spec.md -> Validation plan).
When only 1-2 workouts fit, Pick a workout shows just those options plus a
gentle-stretch recommendation, with no filler options and no error.
Run the same way as tests/browser_check.py:
    python tests/i13_check.py http://localhost:8765/index.html
"""
import os, sys
from playwright.sync_api import sync_playwright
URL=sys.argv[1]; SHOT=sys.argv[2] if len(sys.argv)>2 else None
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get("CHROME") or None)
    page=b.new_page(viewport={"width":390,"height":844}, device_scale_factor=2)
    errs=[]; page.on("pageerror", lambda e: errs.append(str(e)))
    page.goto(URL)
    page.get_by_role("button", name="Male", exact=True).click()
    page.get_by_role("button", name="Next", exact=True).click()
    sore=[m for m in ["shoulders","biceps","core","quads","calves"]]
    for m in sore: page.locator(f'.region[data-muscle="{m}"]').first.click()
    page.locator(".choice", has_text="Back").click()
    for m in ["upper back","lower back","glutes","hamstrings"]: page.locator(f'.region[data-muscle="{m}"]').first.click()
    page.locator(".controls button", has_text="Next").click()
    page.get_by_role("button", name="10 min", exact=True).click()
    crit=page.evaluate("InputFlowApp.state.buildCriteria()")
    page.get_by_role("button", name="Generate workout").click()
    n=page.locator(".workout-flow__option").count()
    text=page.locator(".workout-flow").inner_text()
    ok = n in (1,2) and "stretch" in text.lower()
    print("criteria:", crit["soreMuscles"], crit["minutes"], crit["location"], crit["difficulty"])
    print("options shown:", n, "| stretch recommendation shown:", "stretch" in text.lower())
    if SHOT: page.screenshot(path=SHOT)
    print("I13", "PASS" if ok and not errs else "FAIL", errs[:2])
    b.close()
