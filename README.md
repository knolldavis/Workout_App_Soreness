# Sore-Aware Workout

A web app that builds a workout around the muscles you're sore in. Tap your sore muscles on a body figure, pick how much time you have, where you are (Home, Gym, or Outdoor), and how hard you want to go. The app gives you workout options that avoid those muscles, walks you through one exercise at a time, and finishes with recovery stretches.

**Who it's for:** anyone who wants to keep working out while they're sore, without hurting themselves or pushing through next-day soreness. Beginners are welcome: every exercise shows its sets, reps, equipment, and the muscles it works.

BYU CCE 270 Final Project, Fall 2026: Davis Knoll, Marcus Gutierrez, Riley Stout.

## Try it

**Live app (GitHub Pages):** https://knolldavis.github.io/Workout_App_Soreness/

It works in any modern browser on a phone or a laptop. Nothing to install.

## How to use it

1. **Start:** pick Male or Female so the body figure represents you, then click **Next**.
2. **Sore muscles:** tap each sore muscle on the figure (it turns orange). Switch between **Front** and **Back** to reach every muscle group. Tap again to undo. If every muscle is sore, the app suggests a rest day instead.
3. **Your workout:** choose your time (30 min is already picked), location, and difficulty, then click **Generate workout**.
4. **Pick a workout:** choose one of up to three options. Each shows warm-up time, total time, activity count, and equipment. If no full workout fits, the app offers a recovery day.
5. **Exercise:** follow the light warm-up, then each exercise or timed stretch one at a time. Recovery shows gentle stretch suggestions for selected sore muscles, including hold time per side where applicable; with no sore muscles, it shows a general cooldown. **New workout** starts over.

**Back** always keeps your choices. If no workout fits your choices, the app says so and suggests trying Gym or more time, or taking a recovery day.

| Start | Sore muscles | Workout details |
| --- | --- | --- |
| ![Start screen with gender choice and safety note](images/screenshots/01-start.png) | ![Body figure with quads and calves marked sore](images/screenshots/02-sore-muscles.png) | ![Time, location, and difficulty choices](images/screenshots/03-workout-details.png) |

| Pick a workout | Exercise | When no workout fits |
| --- | --- | --- |
| ![Three workout options](images/screenshots/04-pick-a-workout.png) | ![One exercise with sets and reps](images/screenshots/05-exercise.png) | ![Recovery day with the note "No full workouts fit your choices. Try Gym or more time." and stretches for each sore muscle](images/screenshots/07-no-fit.png) |

## Run it yourself

- **Online:** open https://knolldavis.github.io/Workout_App_Soreness/
- **On your computer:** download or clone this repository and open `index.html` in a browser. No packages or server are needed.

**Run the automated tests** (needs [Node.js](https://nodejs.org/) 18 or newer):

```
node --test exercises.test.js generator.test.js workout.test.js inputs.test.js
```

**Run the browser click-through checks** (needs Python and Playwright):

```
pip install playwright
python -m playwright install chromium
python -m http.server 8765
python tests/browser_check.py http://localhost:8765/index.html
python tests/workout_flow_browser_check.py http://localhost:8765/index.html
```

## How it's built

| File | What it does | Owner |
| --- | --- | --- |
| `index.html` | The page: screen containers, styles, and the order scripts load in | Davis |
| `inputs.js` | Start, Sore muscles (body figure), Rest Day, and Workout details screens; hands the user's choices to the generator | Davis |
| `exercises.js` | The exercise list: muscles worked, equipment, location, difficulty, sets/reps | Marcus |
| `generator.js` | Builds workout options that avoid sore muscles and fit the time, location, and difficulty | Marcus |
| `workout.js` | Pick a workout, one exercise at a time, Recovery, and Done screens | Riley |
| `*.test.js`, `tests/` | Automated tests for each part | Each owner |
| `spec.md` | The design, design review, and validation plan | Team |
| `prompt-logs/` | Every prompt each of us gave our AI agent | Each member |

## Validation

The full plan is in [`spec.md`](spec.md) → Validation plan. Latest results:

| Part | Tests | Result |
| --- | --- | --- |
| Exercise list | `exercises.test.js` | 7 / 7 pass |
| Generator | `generator.test.js` | 45 / 45 pass |
| Workout flow | `workout.test.js` | 9 / 9 pass |
| Input screens | `inputs.test.js` (I1–I12, I15–I16) | 14 / 14 pass |
| Whole app in a browser | `tests/browser_check.py` (full input-to-workout flow) | 36 / 36 pass |
| Only 1–2 workouts fit (I13) | `tests/i13_check.py` | Pass |
| Riley workout screens | `tests/workout_flow_browser_check.py` | 17 / 17 pass |

## Team contributions

**Davis Knoll (knolldavis): input screens and page.** Set up the repository, team rules (`AGENTS.md`), and the spec skeleton; wrote the Users, Screens, Inputs, and Team workflow sections and the screen wireframe; ran the agent design review and recorded the team's decisions; wrote the input validation cases (I1–I18) and drafted the generator cases (G1–G12). Built `index.html` and `inputs.js`: the Start screen with the safety note, the clickable male and female body figures, the Rest Day screen, Workout details with defaults, the hand-off to the generator and workout flow, and a fallback screen if the generator fails. Wrote `inputs.test.js`, `tests/browser_check.py`, and `tests/i13_check.py`, fixed the issue they found, and retested after each teammate update.

**Marcus Gutierrez (Person 2):** I worked on the exercise database and the logic behind generating workouts. I developed the database of 65 exercises and 22 recovery stretches. I created the filtering and calculation logic based on soreness, location, difficulty, and available time. I also developed the logic for generating up to three different workout options and tested all 54 combinations of user inputs.

**Riley Stout (rstout19): workout screens.** Wrote the Outputs, Platform and structure, and Out of scope sections, plus validation cases R1–R19. Built `workout.js` to present available workout options, display generator warm-up suggestions, guide the user through exercises and timed stretches, show Recovery recommendations from the generator helper, and finish with Done. The flow consumes the generator contract directly; `workout.test.js` covers navigation, validation, and generator-provided recommendations.

## Outside resources and data sources

- Exercise list, sets/reps, and timing rules: written by the team (Marcus) for this project; no outside data set was used.
- [BYU CCE 270 Final Project instructions](https://byu-cce270.readthedocs.io/en/latest/unit3/07_final_project/final_pro_class/)
- [GitHub Pages](https://pages.github.com/) for hosting
- [Node.js test runner](https://nodejs.org/api/test.html) and [Playwright](https://playwright.dev/python/) for testing
- AI coding agents (including Claude and GitHub Copilot) helped write the spec, code, and tests. Every prompt is in `prompt-logs/`.

The app gives general exercise suggestions, not medical advice. Stop if you feel sharp pain.
