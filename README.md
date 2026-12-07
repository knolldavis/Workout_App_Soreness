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
4. **Pick a workout:** choose one of the options. Each shows its total time, number of exercises, and equipment.
5. **Exercise:** follow one exercise at a time and click **Next**. After the last one you'll get recovery stretches, then a finish screen with recovery tips. **New workout** starts over.

**Back** always keeps your choices. If no workout fits your choices, the app says so and suggests trying Gym or more time, or taking a recovery day.

| Start | Sore muscles | Workout details |
| --- | --- | --- |
| ![Start screen with gender choice and safety note](images/screenshots/01-start.png) | ![Body figure with quads and calves marked sore](images/screenshots/02-sore-muscles.png) | ![Time, location, and difficulty choices](images/screenshots/03-workout-details.png) |

| Pick a workout | Exercise | No workout fits |
| --- | --- | --- |
| ![Three workout options](images/screenshots/04-pick-a-workout.png) | ![One exercise with sets and reps](images/screenshots/05-exercise.png) | ![Message suggesting Gym, more time, or a recovery day](images/screenshots/07-no-fit.png) |

## Run it yourself

- **Online:** open https://knolldavis.github.io/Workout_App_Soreness/
- **On your computer:** download or clone this repository and open `index.html` in a browser. No packages or server are needed.

**Run the automated tests** (needs [Node.js](https://nodejs.org/) 18 or newer):

```
node --test exercises.test.js generator.test.js workout.test.js inputs.test.js
```

**Run the browser click-through check** for the input screens (needs Python and Playwright):

```
pip install playwright
python -m playwright install chromium
python -m http.server 8765
python tests/browser_check.py http://localhost:8765/index.html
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
| Exercise list | `exercises.test.js` | 3 / 3 pass |
| Generator | `generator.test.js` | 25 / 25 pass |
| Workout flow | `workout.test.js` | 8 / 8 pass |
| Input screens | `inputs.test.js` (I1–I16) | 14 / 14 pass |
| Whole app in a browser | `tests/browser_check.py` (I1–I18 + full workout) | 36 / 36 pass |

## Team contributions

**Davis Knoll (knolldavis): input screens and page.** Set up the repository, team rules (`AGENTS.md`), and the spec skeleton; wrote the Users, Screens, Inputs, and Team workflow sections and the screen wireframe; ran the agent design review and recorded the team's decisions; wrote the input validation cases (I1–I18) and drafted the generator cases (G1–G12). Built `index.html` and `inputs.js`: the Start screen with the safety note, the clickable male and female body figures, the Rest Day screen, Workout details with defaults, the hand-off to the generator and workout flow, and the "No full workouts fit" screen. Wrote `inputs.test.js` and `tests/browser_check.py` and fixed the issue they found.

**Marcus Gutierrez (gutie10): exercise list and workout generator.** _Draft from Marcus's commit history; Marcus, please rewrite this in your own words._ Wrote the Purpose and Calculations sections, including difficulty levels, multi-location exercises, primary and secondary muscles, exercise families, warm-up timing, and themed options. Built `exercises.js` (65 exercises across Home, Gym, and Outdoor at three difficulty levels) and `generator.js` (filters by sore muscles, location, difficulty, and time; estimates exercise time; builds three workouts as close to the selected time as possible), with 25 generator tests.

**Riley Stout (rstout19): workout screens.** _Draft from Riley's commit history; Riley, please rewrite this in your own words._ Wrote the Outputs, Platform and structure, and Out of scope sections and the workout validation cases (R1–R13). Built `workout.js`: choosing a workout, stepping through exercises with Back and Next, Recovery, and Done, and connected it directly to the generator's output, with tests in `workout.test.js`.

## Outside resources and data sources

- Exercise list, sets/reps, and timing rules: written by the team (Marcus) for this project; no outside data set was used.
- [BYU CCE 270 Final Project instructions](https://byu-cce270.readthedocs.io/en/latest/unit3/07_final_project/final_pro_class/)
- [GitHub Pages](https://pages.github.com/) for hosting
- [Node.js test runner](https://nodejs.org/api/test.html) and [Playwright](https://playwright.dev/python/) for testing
- AI coding agents (including Claude and GitHub Copilot) helped write the spec, code, and tests. Every prompt is in `prompt-logs/`.

The app gives general exercise suggestions, not medical advice. Stop if you feel sharp pain.
