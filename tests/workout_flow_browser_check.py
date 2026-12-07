"""Browser checks for Riley's generator-contract workout flow."""
import sys
from playwright.sync_api import sync_playwright

URL = sys.argv[1]
results = []


def check(name, passed, detail=""):
    results.append((name, bool(passed), detail))


def mount(page, options, sore_muscles):
    page.evaluate(
        """({options, soreMuscles}) => {
          document.querySelector('#input-screens').hidden = true;
          const root = document.querySelector('#workout-screens');
          root.hidden = false;
          WorkoutFlow.mount(root, { options, soreMuscles });
        }""",
        {"options": options, "soreMuscles": sore_muscles},
    )


exercise = {
    "exerciseFamily": "push",
    "name": "Sample press",
    "primaryMuscles": ["chest"],
    "secondaryMuscles": ["triceps"],
    "equipment": "None",
    "locations": ["Home"],
    "difficulty": "Beginner",
    "minutes": None,
    "setsReps": "2 sets of 8 reps",
    "image": "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg'/%3E",
}
stretch = {
    "type": "stretch",
    "name": "Doorway chest stretch",
    "muscleGroup": "chest",
    "holdSeconds": 20,
    "sides": 1,
    "totalSeconds": 20,
    "equipment": "None",
    "locations": ["Home", "Gym", "Outdoor"],
}
option = {
    "label": "Chest theme",
    "warmUpMinutes": 2,
    "warmUpActivities": ["Gentle marching"],
    "totalMinutes": 8,
    "equipment": "No equipment",
    "exercises": [exercise, stretch],
    "stretchReminder": "Stretch gently and stop if you feel pain.",
}

with sync_playwright() as playwright:
    browser = playwright.chromium.launch()
    page = browser.new_page(viewport={"width": 390, "height": 844})
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(URL)

    mount(page, [option], ["chest"])
    option_card = page.locator(".workout-flow__option")
    check("one option is shown", option_card.count() == 1)
    check("option includes warm-up and total time", "2 min warm-up" in option_card.inner_text())
    check("limited options recommend Recovery stretches", "Only 1 workout option fits" in page.locator(".workout-flow").inner_text())

    option_card.click()
    warm_up_text = page.locator(".workout-flow").inner_text()
    check("first activity shows warm-up duration and generator suggestions",
          "2 min" in warm_up_text and
          "Suggested warm-up activities:" in warm_up_text and
          all(activity in warm_up_text for activity in option["warmUpActivities"]))
    exercise_text = page.locator(".workout-flow").inner_text()
    check("exercise details and safety are shown", all(value in exercise_text for value in [
        exercise["name"],
        f"Primary muscles: {', '.join(exercise['primaryMuscles'])}",
        f"Secondary muscles: {', '.join(exercise['secondaryMuscles'])}",
        "Skip any exercise that causes pain.",
    ]))
    check("exercise screen omits images and image placeholders",
          page.locator(".workout-flow img, .workout-flow__image-placeholder, .workout-flow [role='img']").count() == 0)

    page.locator(".workout-flow__next").click()
    stretch_text = page.locator(".workout-flow").inner_text()
    check("tagged stretch shows its hold and muscles", all(value in stretch_text for value in [
        stretch["name"],
        f"Hold for {stretch['holdSeconds']} sec" +
        (" per side" if stretch["sides"] == 2 else ""),
        f"Muscle group: {stretch['muscleGroup']}",
        f"Activity 2 of {len(option['exercises'])}",
    ]))
    check("stretch screen omits images and image placeholders",
          page.locator(".workout-flow img, .workout-flow__image-placeholder, .workout-flow [role='img']").count() == 0)
    page.locator(".workout-flow__back").click()
    check("Back returns to the previous activity", exercise["name"] in page.locator(".workout-flow").inner_text())
    page.locator(".workout-flow__next").click()
    page.locator(".workout-flow__next").click()
    recovery_text = page.locator(".workout-flow").inner_text()
    chest_recommendations = page.evaluate(
        "() => WorkoutGenerator.getRecoveryRecommendations(['chest'])"
    )
    expected_stretches = [
        f"{item['muscleGroup']}: {item['name']}; hold for {item['holdSeconds']} sec" +
        (" per side" if item["sides"] == 2 else "") + "."
        for item in chest_recommendations["stretches"]
    ]
    check("Recovery shows the generator's selected-muscle stretch choices",
          all(value in recovery_text for value in expected_stretches))
    check("Recovery screen omits images and image placeholders",
          page.locator(".workout-flow img, .workout-flow__image-placeholder, .workout-flow [role='img']").count() == 0)
    page.locator(".workout-flow__finish").click()
    check("Done completes the selected workout", "You finished a 8 min workout." in page.locator(".workout-flow").inner_text())

    page.evaluate(
        """() => {
          const root = document.querySelector('#workout-screens');
          root.hidden = false;
          window.backEvents = 0;
          root.addEventListener('workout:back-to-details', () => window.backEvents++);
        }"""
    )
    mount(page, [option, {**option, "label": "Second theme"}], ["chest"])
    check("two options are shown without fillers",
          page.locator(".workout-flow__option").count() == 2)
    mount(page, [{**option, "warmUpActivities": []}], ["quads", "hamstrings", "glutes", "calves"])
    page.locator(".workout-flow__option").click()
    check("empty warm-up suggestions are explained",
          "No suggested warm-up activities fit the sore muscles you selected."
          in page.locator(".workout-flow").inner_text())
    mount(page, [option], [])
    limited_general = page.locator(".workout-flow").inner_text()
    check("one option with no soreness recommends a general cooldown",
          "Only 1 workout option fits" in limited_general and
          "general gentle cooldown" in limited_general)
    mount(page, [], ["calves"])
    no_option_text = page.locator(".workout-flow").inner_text()
    calf_recommendations = page.evaluate(
        "() => WorkoutGenerator.getRecoveryRecommendations(['calves'])"
    )
    expected_calf_stretches = [
        f"{item['muscleGroup']}: {item['name']}; hold for {item['holdSeconds']} sec" +
        (" per side" if item["sides"] == 2 else "") + "."
        for item in calf_recommendations["stretches"]
    ]
    check("zero options show recovery and generator sore-muscle stretches",
          "No full workouts fit your choices. Try Gym or more time." in no_option_text and
          all(value in no_option_text for value in expected_calf_stretches))
    page.get_by_role("button", name="Back", exact=True).click()
    check("zero-option Back returns to workout details", page.evaluate("window.backEvents") == 1)
    mount(page, [], [])
    general_cooldown = page.locator(".workout-flow").inner_text()
    general_recommendations = page.evaluate(
        "() => WorkoutGenerator.getRecoveryRecommendations([])"
    )
    check("empty soreness shows a general cooldown",
          all(item["name"] in general_cooldown
              for item in general_recommendations["stretches"]))
    page.get_by_role("button", name="Finish", exact=True).click()
    check("recovery-only Done has no workout assumption", "You finished your recovery session." in page.locator(".workout-flow").inner_text())

    unexpected_errors = [error for error in errors if error]
    check("no browser runtime errors", not unexpected_errors, unexpected_errors[:3])
    browser.close()

passed = sum(ok for _, ok, _ in results)
for name, ok, detail in results:
    print(("PASS " if ok else "FAIL ") + name + ("" if ok else f" -> {detail}"))
print(f"\n{passed}/{len(results)} checks passed")
if passed != len(results):
    raise SystemExit(1)
