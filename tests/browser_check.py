"""Davis Knoll (knolldavis): click through the app in a headless browser and check
validation cases I1-I18 (spec.md -> Validation plan) plus the end-to-end workout flow.

Run:  pip install playwright && python -m playwright install chromium
      python -m http.server 8765          (from the repo folder, in one terminal)
      python tests/browser_check.py http://localhost:8765/index.html [screenshot-folder]
Set CHROME=/path/to/chrome to use an installed Chrome instead of Playwright's Chromium.
"""
import os, sys
from playwright.sync_api import sync_playwright

URL = sys.argv[1]
SHOTS = sys.argv[2] if len(sys.argv) > 2 else None
results = []

def check(case, ok, detail=""):
    results.append((case, bool(ok), detail))

def screen(page):
    return page.eval_on_selector("#input-screens", "e => e.hidden ? 'workout' : e.dataset.screen")

def criteria(page):
    return page.evaluate("InputFlowApp.state.buildCriteria()")

def click_text(page, text):
    page.get_by_role("button", name=text, exact=True).first.click()

def tap(page, muscle):
    page.locator(f'.region[data-muscle="{muscle}"]').first.click()

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get("CHROME") or None)
    page = browser.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.goto(URL)

    # I18 + I1
    check("I18 safety note on Start", page.get_by_text("Stop if you feel sharp pain.").is_visible())
    nxt = page.get_by_role("button", name="Next", exact=True)
    check("I1 Next disabled before gender", nxt.is_disabled())
    click_text(page, "Male"); click_text(page, "Female")
    pressed = page.eval_on_selector_all(".choice[aria-pressed=true]", "els => els.map(e => e.textContent)")
    check("I1 only one gender highlighted", pressed == ["Female"], pressed)
    if SHOTS: page.screenshot(path=f"{SHOTS}/01-start.png")
    click_text(page, "Next")
    check("I1 Next moves to Sore muscles", screen(page) == "sore")

    # I2: female figure shown
    label = page.get_attribute(".figure", "aria-label")
    check("I2 female figure shown", label.startswith("Female"), label)

    # I3/I4
    tap(page, "quads")
    check("I3 list reads quads", page.inner_text("#sore-list") == "Sore: quads")
    check("I3 hand-off exactly quads", criteria(page)["soreMuscles"] == ["quads"])
    tap(page, "quads")
    check("I4 second tap un-selects", criteria(page)["soreMuscles"] == [] and page.inner_text("#sore-list") == "Sore: none yet")

    # I5
    tap(page, "calves")
    page.locator(".choice", has_text="Back").click()  # view toggle, not the Back control
    back_calves = page.locator('.region[data-muscle="calves"][aria-pressed="true"]').count()
    has_triceps = page.locator('.region[data-muscle="triceps"]').count()
    check("I5 calves still selected on back view", back_calves == 2, back_calves)
    check("I5 triceps only on back view", has_triceps == 2)
    page.locator(".choice", has_text="Front").click()
    check("I5 no triceps on front view", page.locator('.region[data-muscle="triceps"]').count() == 0)
    check("I5 selection unchanged by view switching", criteria(page)["soreMuscles"] == ["calves"])
    if SHOTS:
        tap(page, "quads")
        page.screenshot(path=f"{SHOTS}/02-sore-muscles.png")
        tap(page, "quads")

    # I7 (10 of 11) then I6 (11)
    all_m = page.evaluate("InputFlow.MUSCLE_GROUPS")
    for m in all_m:
        if m in ("calves",):
            continue
        view_needed = "back" if m in ("upper back", "lower back", "triceps", "glutes", "hamstrings") else "front"
        page.locator(".choice", has_text="Back" if view_needed == "back" else "Front").click()
        if m != "chest":  # leave chest out -> 10 of 11
            tap(page, m)
    check("I7 setup: 10 selected", len(criteria(page)["soreMuscles"]) == 10, criteria(page)["soreMuscles"])
    page.locator(".controls button", has_text="Next").click()
    check("I7 10 of 11 goes to Workout details", screen(page) == "details")
    page.locator(".controls button", has_text="Back").click()
    page.locator(".choice", has_text="Front").click()
    tap(page, "chest")
    page.locator(".controls button", has_text="Next").click()
    check("I6 all 11 -> Rest Day", screen(page) == "rest")
    check("I6 rest advice shown", all(page.get_by_text(t, exact=True).is_visible() for t in ["Rest", "Hydrate", "Light stretching"]))
    click_text(page, "Start over")
    snap = page.evaluate("InputFlowApp.state.getSnapshot()")
    check("I12 Start over clears everything", snap == {"screen": "start", "gender": None, "view": "front", "soreMuscles": [], "minutes": 30, "location": "Home", "difficulty": "Beginner"}, snap)

    # I8 + I9 defaults
    click_text(page, "Male"); click_text(page, "Next"); page.locator(".controls button", has_text="Next").click()
    check("I8 none selected allowed", screen(page) == "details" and criteria(page)["soreMuscles"] == [])
    c = criteria(page)
    check("I9 defaults 30/Home/Beginner", (c["minutes"], c["location"], c["difficulty"]) == (30, "Home", "Beginner"), c)
    pressed = page.eval_on_selector_all(".choice[aria-pressed=true]", "els => els.map(e => e.textContent)")
    check("I9 defaults highlighted", pressed == ["30 min", "Home", "Beginner"], pressed)

    # I10
    click_text(page, "45 min"); click_text(page, "Gym"); click_text(page, "Advanced"); click_text(page, "10 min")
    pressed = page.eval_on_selector_all(".choice[aria-pressed=true]", "els => els.map(e => e.textContent)")
    c = criteria(page)
    check("I10 one per row, last wins", pressed == ["10 min", "Gym", "Advanced"] and (c["minutes"], c["location"], c["difficulty"]) == (10, "Gym", "Advanced"), pressed)

    # I11 Back keeps choices
    page.locator(".controls button", has_text="Back").click()
    tap(page, "chest")
    page.locator(".controls button", has_text="Back").click()
    check("I11 back to Start keeps gender", page.locator(".choice[aria-pressed=true]").inner_text() == "Male")
    click_text(page, "Next"); page.locator(".controls button", has_text="Next").click()
    c = criteria(page)
    check("I11 choices kept after Back x2", c["soreMuscles"] == ["chest"] and (c["minutes"], c["location"], c["difficulty"]) == (10, "Gym", "Advanced"), c)

    # Integration: a combination the current generator can build
    click_text(page, "30 min"); click_text(page, "Home"); click_text(page, "Beginner")
    if SHOTS: page.screenshot(path=f"{SHOTS}/03-workout-details.png")
    click_text(page, "Generate workout")
    check("INT generate opens workout flow", screen(page) == "workout")
    n_opts = page.locator(".workout-flow__option").count()
    check("INT 3 options shown (current generator)", n_opts == 3, n_opts)
    if SHOTS: page.screenshot(path=f"{SHOTS}/04-pick-a-workout.png")
    # I11 back from Pick a workout keeps choices
    page.locator(".workout-flow > .workout-flow__back").click()
    c = criteria(page)
    check("I11 Back from Pick a workout -> details, choices kept", screen(page) == "details" and c["soreMuscles"] == ["chest"] and c["minutes"] == 30, c)
    # I16 double-click Generate
    page.get_by_role("button", name="Generate workout").dblclick()
    check("I16 double-click Generate: still one set of 3 options", screen(page) == "workout" and page.locator(".workout-flow__option").count() == 3)
    # walk the whole workout
    page.locator(".workout-flow__option").first.click()
    steps = 0
    if SHOTS: page.screenshot(path=f"{SHOTS}/05-exercise.png")
    while page.locator(".workout-flow__next").count() and steps < 30:
        page.locator(".workout-flow__next").click(); steps += 1
    check("INT reached Recovery", page.locator(".workout-flow__finish").count() == 1, steps)
    page.locator(".workout-flow__finish").click()
    check("INT reached Done", page.locator(".workout-flow__new-workout").count() == 1)
    if SHOTS: page.screenshot(path=f"{SHOTS}/06-done.png")
    page.locator(".workout-flow__new-workout").click()
    snap = page.evaluate("InputFlowApp.state.getSnapshot()")
    check("I12 New workout clears everything", snap["screen"] == "start" and snap["gender"] is None and snap["soreMuscles"] == [] and snap["minutes"] == 30, snap)

    # I14: criteria for which the current generator returns no workout options
    click_text(page, "Male"); click_text(page, "Next")
    for m in ["chest", "shoulders", "biceps", "core", "quads", "calves"]:
        tap(page, m)
    page.locator(".choice", has_text="Back").click()
    for m in ["upper back", "lower back", "glutes", "hamstrings"]:
        tap(page, m)
    page.locator(".controls button", has_text="Next").click()
    click_text(page, "10 min"); click_text(page, "Outdoor"); click_text(page, "Advanced")
    click_text(page, "Generate workout")
    check("I14 recovery screen instead of crash", screen(page) == "workout" and page.locator(".workout-flow__finish").count() == 1, screen(page))
    recovery_text = page.locator(".workout-flow").inner_text()
    check("I14 note and selected-muscle stretches shown", all(value in recovery_text for value in [
        "No full workouts fit your choices. Try Gym or more time.",
        "For sore muscles:",
        "Stretch gently and stop if you feel pain.",
    ]))
    if SHOTS: page.screenshot(path=f"{SHOTS}/07-no-fit.png")
    page.get_by_role("button", name="Back", exact=True).click()
    check("I14 Back to details keeps choices", screen(page) == "details" and len(criteria(page)["soreMuscles"]) == 10)

    # I17 phone width
    page.set_viewport_size({"width": 375, "height": 700})
    sw = page.evaluate("document.documentElement.scrollWidth")
    check("I17 no sideways scroll at 375 px (details)", sw <= 375, sw)
    page.locator(".controls button", has_text="Back").click()
    sw = page.evaluate("document.documentElement.scrollWidth")
    check("I17 no sideways scroll at 375 px (sore)", sw <= 375, sw)

    unexpected = [e for e in errors if "Generator could not build" not in e]
    check("No page/console errors", not unexpected, unexpected[:3])
    browser.close()

passed = sum(ok for _, ok, _ in results)
for case, ok, detail in results:
    print(("PASS " if ok else "FAIL ") + case + ("" if ok else f"  -> {detail}"))
print(f"\n{passed}/{len(results)} checks passed")
