# Workout App (Soreness-Aware) — Spec

> Each section has an owner, who writes it and commits it from their own GitHub account.

## Purpose

_Owner: Marcus Gutierrez (gutie10)_

This app builds a workout that avoids muscles the user says are sore or fatigued.

## Users

_Owner: Davis Knoll (knolldavis)_

**Who:** Anyone who wants to work out but is sore or fatigued from a previous workout and doesn't want to hurt themselves, push too far, or work through next-day soreness.

**What they already know:**
- They know which parts of their body feel sore.
- They know how much time they have and whether they're at home or at a gym.
- They may be beginners. We do not assume they know exercise names, sets/reps, or which muscles an exercise works. The app tells them.

**What they need from the app:**
- A workout they can start right away that avoids their sore muscles.
- Simple screens with few buttons and clear labels, so the app feels motivating, not intimidating.

## Screens

_Owner: Davis Knoll (knolldavis)_

The app is one page that shows one screen at a time. Each screen has a clear title and one main button.

| # | Screen | What the user sees | What the user does | Next |
| --- | --- | --- | --- | --- |
| 1 | Start | App name, one-line description, gender choice (Male / Female), and the safety note "Stop if you feel sharp pain." | Picks a gender, clicks **Next** | 2 |
| 2 | Sore muscles | A male or female body figure (front and back views) with tappable muscle groups. Tapped groups turn orange. A list under the figure names what's selected. | Taps sore muscles (or none), clicks **Next** | 3, or Rest Day if every muscle is selected |
| 2b | Rest Day | "Everything's sore": the app tells the user to rest, hydrate, and do some light stretching instead of working out | Clicks **Start over** | 1 |
| 3 | Workout details | Time available (30 min already selected), location, difficulty (see Inputs) | Changes anything they want, clicks **Generate workout** | 4 |
| 4 | Pick a workout | Up to 3 workout options with different muscle-group themes when possible. Each shows its theme, warm-up time, total time, number of activities, and equipment. If 1 or 2 options are available, show them and recommend gentle stretches for the selected sore muscles (or a general cooldown if none are selected). If none are available, recommend a recovery day with gentle stretches and show the note "No full workouts fit your choices. Try Gym or more time." instead of an error. | Selects an option if available | 5, or Recovery if none are available |
| 5 | Exercise | Before the first activity, show a light warm-up, its duration, and the generator's `warmUpActivities` suggestions. Then show one exercise or timed stretch at a time: name, muscles, sets/reps or duration/hold time, equipment when relevant, and activity progress. Do not display workout or stretch images or image placeholders. Exercise screens remind users to skip painful exercises and stop if they feel sharp pain; stretch screens remind them not to bounce or force stretches and to stop if they feel sharp pain. | Clicks **Next** (or **Back**) | 5 again, then 6 after the last |
| 6 | Recovery | Use the generator's recovery helper to show its reminder and both gentle stretch suggestions for each sore muscle group, with hold times labeled in sec and per side when applicable. With no sore muscles, show the helper's general gentle cooldown. | Clicks **Finish** | 7 |
| 7 | Done | Congratulations message, plus nutrition, protein, and hydration reminders | Clicks **New workout** | 1 |

**Back and reset rule:** **Back** always keeps the user's choices (gender, sore muscles, time, location, difficulty). Only **Start over** (Rest Day) and **New workout** (Done) clear them and return to Start.

**Safety note:** "Stop if you feel sharp pain." appears on the Start screen and on every workout activity screen. Exercise screens also remind users to skip painful exercises; stretch screens say not to bounce or force a stretch. The app gives no medical advice (see Out of scope).

Persons 1, 2, and 3 own screens 1–3 (+2b), screen 4's options logic, and screens 4–7 respectively (see Team workflow).

**Wireframe:** [images/wireframe.png](images/wireframe.png)

![Screen wireframe](images/wireframe.png)

## Inputs

_Owner: Davis Knoll (knolldavis)_

| Input | Screen | Type | Options / range | Required? | Notes |
| --- | --- | --- | --- | --- | --- |
| Gender | 1 | Pick one | Male, Female | Yes | Shows a male or female body figure on screen 2, so every user sees a figure that represents them. It does not change which exercises are picked. |
| Sore muscles | 2 | Tap any number | The 11 muscle groups below | No (none = full workout allowed) | All 11 selected = Rest Day screen (rest, hydrate, light stretching) instead of a workout. |
| Time available | 3 | Pick one | 10, 15, 20, 30, 45, 60 min | No (default: 30 min) | Total workout time, including rest between sets. If the user doesn't pick a time, 30 min is used. |
| Location | 3 | Pick one | Home, Gym, Outdoor | Yes (default: Home) | Home: no equipment. Gym: bodyweight or gym equipment. Outdoor: bodyweight, walking/running, or a park bench or steps; no other equipment. |
| Difficulty | 3 | Pick one | Beginner, Intermediate, Advanced | Yes | Default: Beginner. Selects eligible exercise levels and workout intensity. |

Using pick-lists (not typed text) for every input means the user can't enter a bad value. The **Next** button on screen 1 stays disabled until a gender is picked. On screen 3, time starts at 30 min, location at Home, and difficulty at Beginner, so **Generate workout** always has a complete set of inputs.

**Muscle group names** (shared by the body figure and the exercise list — everyone must use these exact names):
chest, shoulders, biceps, triceps, upper back, lower back, core, glutes, quads, hamstrings, calves

**Hand-off to the generator.** When the user clicks **Generate workout**, the input screens pass this to Person 2's generator:

| Field | Meaning | Example |
| --- | --- | --- |
| gender | Selected gender | Male |
| soreMuscles | List of sore muscle groups (may be empty) | quads, hamstrings, calves |
| minutes | Time available (min) | 30 |
| location | Home, Gym, or Outdoor | Home |
| difficulty | Beginner, Intermediate, or Advanced | Beginner |

## Calculations

_Owner: Marcus Gutierrez (gutie10)_

**Recommended warm-up duration (min) by location and selected workout duration:**

| Location | 10 min | 15 min | 20 min | 30 min | 45 min | 60 min |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Home | 1 | 2 | 2 | 3 | 4 | 5 |
| Gym | 2 | 3 | 4 | 5 | 5 | 7 |
| Outdoor | 2 | 2 | 3 | 3 | 4 | 5 |

**Warm-up activity suggestions:** Home uses gentle marching (quads, hamstrings, glutes, calves) and shoulder rolls (shoulders, upper back). Gym uses easy treadmill walking or stationary cycling (quads, hamstrings, glutes, calves). Outdoor uses relaxed walking (quads, hamstrings, glutes, calves) and gentle arm swings (chest, shoulders, upper back). Include only suggestions whose target muscles are not selected as sore; if none are suitable, return an empty `warmUpActivities` list. Keep the movement low-intensity and appropriate for the planned workout. Users may need additional warm-up time depending on intensity.

1. Exclude an exercise when any of its `primaryMuscles` are selected as sore. A sore `secondaryMuscles` match does not exclude it. After applying all hard restrictions, prefer exercises without sore secondary muscles when suitable alternatives are available; secondary soreness alone must not prevent a workout from being generated.
2. Include each exercise in every location where it can reasonably be performed. Home allows bodyweight exercises only; Gym allows bodyweight exercises and gym equipment; Outdoor allows bodyweight exercises, walking/running, and park benches or steps. Keep only exercises whose `locations` list includes the selected location and whose difficulty is allowed:
   - Beginner: Beginner exercises only.
   - Intermediate: Beginner and Intermediate exercises.
   - Advanced: Beginner, Intermediate, and Advanced exercises.
3. Apply intensity based on the user's selected difficulty, including to exercises from lower difficulty levels: use 2 sets for Beginner, 3 sets for Intermediate, and 4 sets for Advanced, keeping the exercise's listed reps per set. For timed exercises, multiply listed minutes by 1 for Beginner, 1.5 for Intermediate, or 2 for Advanced, then round up to a whole minute.
4. Choose the recommended warm-up duration from the table based on the selected location and total workout duration. Reserve this time within the user's selected duration before calculating time for exercises or stretches. The available activity time is the selected duration minus the warm-up duration. Additional warm-up time may be needed depending on intensity; include any additional time in the selected duration and reduce activity time accordingly. Do not add a workout warm-up to recovery-only recommendations.
5. Estimate rep-based exercise time using adjusted sets, 3 seconds per rep, and 60 seconds of rest between sets. Count both sides for per-side prescriptions. Use the adjusted duration for timed exercises. Exclude an exercise if its estimated time exceeds the available activity time after warm-up.
6. Build each workout from eligible exercises, choosing no more than one exercise from each `exerciseFamily` within a workout. Choose combinations that get as close as possible to the available activity time without going over. Prioritize different themes based on available non-sore primary muscles, such as chest and triceps, back and biceps, lower body, core, or full body. A themed option's label must be supported by at least one workout exercise whose `primaryMuscles` include a group named in that theme; a Full Body option uses exercises with at least three primary muscles. If a specific theme does not have enough eligible exercises, use other eligible non-sore muscles or make a full-body option. When at least one eligible workout exercise is available, gentle stretches from the Recovery table may be added to use remaining activity time; they may target sore muscles because they are recovery activities, not workout exercises. Stretches alone do not create a workout option; if no workout exercise is eligible, follow D3 and recommend a recovery day. Minimize repeated exercises between options when possible; different options may use different variations from the same family. Do not require workouts to fill the available activity time when there are not enough suitable activities.
7. Count warm-up duration, exercise duration, and prescribed stretch hold times toward each option's total time. For a stretch held on both sides, count the hold time for each side. Sum the exercise seconds and all stretch seconds, then round the combined activity duration up to whole minutes. Keep every option within the selected duration and never relax soreness, location, equipment, difficulty, or time restrictions for workout exercises.
8. Create up to three distinct workout options with different themes when possible. Each option includes a theme label, warm-up time (min), total time (min), required equipment, and exercises or timed stretches. Total time includes warm-up plus exercises and stretches. Each option may use at most one exercise from any family; different options may use different family variations. If there are too few unique eligible families, return fewer options or a shorter workout rather than repeating a family. If 1 or 2 valid options are available, return them and recommend gentle stretches for the selected sore muscles. If none are available, return no workout options and recommend a recovery day with gentle stretches instead of an error.

## Outputs

_Owner: Riley Stout (rstout19)_

The workout flow receives zero to three generated workout options. Each available option's label identifies its theme and shows its warm-up time (min), total time (min), number of activities, and required equipment. When 1 or 2 options are available, show them and recommend gentle stretches for selected sore muscles (or a general cooldown if none are selected). When no options are available, show "No full workouts fit your choices. Try Gym or more time." and offer a recovery day with gentle stretches instead of an error.

After an option is chosen, the app shows its light warm-up duration and the generator's suggested warm-up activities, then presents its exercises and any timed stretches in order, one at a time. If the generator has no suitable warm-up suggestions, the app says so. Each exercise shows its name, primary muscles, secondary muscles when present, sets and reps or duration (min), and equipment. Each stretch shows its name, target muscle group, and hold time (sec), labeled per side when applicable. Workout and stretch images are not displayed, and no image placeholders are shown. Progress shows the user's position in the activity list (for example, "Activity 2 of 6"). The user can go back or continue; continuing from the final item opens Recovery.

Recovery calls `WorkoutGenerator.getRecoveryRecommendations(soreMuscles)` and shows its reminder and stretch choices. For each sore muscle group, show the two returned gentle stretches and the hold time per side when applicable. With no sore muscles, show the helper's general gentle cooldown. Stretch holds are gentle and equipment-free; stop if a stretch causes pain.

| Muscle group | Stretch 1 | Hold time (sec) | Stretch 2 | Hold time (sec) |
| --- | --- | --- | --- | --- |
| chest | Standing Chest Opener | 20 | Low-T Chest Stretch | 20 |
| shoulders | Cross-Body Shoulder Stretch | 20 per side | Overhead Side-Reach Stretch | 15 per side |
| biceps | Straight-Arm Biceps Stretch | 15 per side | Seated Biceps Stretch | 15 per side |
| triceps | Overhead Triceps Stretch | 20 per side | Lying Overhead Triceps Stretch | 20 per side |
| upper back | Standing Self-Hug Stretch | 20 | Kneeling Child's-Pose Reach | 20 |
| lower back | Supine Knee-to-Chest Stretch | 20 per side | Supine Lower-Back Rotation | 15 per side |
| core | Standing Side-Bend Stretch | 15 per side | Seated Trunk Rotation | 15 per side |
| glutes | Supine Figure-Four Stretch | 20 per side | Seated Figure-Four Stretch | 20 per side |
| quads | Side-Lying Quad Stretch | 20 per side | Standing Quad Stretch | 20 per side |
| hamstrings | Supine Hamstring Stretch | 20 per side | Seated Single-Leg Hamstring Stretch | 20 per side |
| calves | Straight-Knee Calf Stretch | 20 per side | Bent-Knee Calf Stretch | 20 per side |

Finishing recovery opens the Done screen, which congratulates the user and gives simple nutrition, protein, and hydration reminders. **New workout** returns to the Start screen.

**Generator output contract:** `generateWorkoutOptions(criteria)` returns an array of zero to three valid options. It does not throw merely because fewer than three options can be built; when no workout exercises are eligible, it returns an empty array, never a stretch-only option. Each option has `label` (its theme), `warmUpActivities` (the location-appropriate suggestions that do not target sore muscles), `warmUpMinutes`, `totalMinutes`, `equipment`, and `exercises`. `warmUpActivities` is an array of activity-name strings and may be empty when all suggestions target sore muscles. `warmUpMinutes` is based on the selected location and total duration using the table above, plus any needed extra warm-up time. `totalMinutes` includes warm-up, exercise durations, and timed stretches, and never exceeds the selected duration. An option's `exercises` array may contain regular exercise records and timed stretch activities. A regular exercise record has `name`, `exerciseFamily`, `primaryMuscles`, `secondaryMuscles`, `equipment`, `locations`, `difficulty`, `minutes`, `setsReps`, and `image`. Variations in the same family share the same `exerciseFamily`; each option contains at most one regular exercise record from each family. `primaryMuscles` and `secondaryMuscles` use exact shared muscle names, the primary list is nonempty, and no muscle appears in both lists. A timed stretch activity has `type: "stretch"`, `name`, `muscleGroup`, `holdSeconds`, `sides`, `totalSeconds`, `equipment`, and `locations`. `holdSeconds` is the hold for one side; `sides` is 1 or 2; `totalSeconds` equals `holdSeconds * sides`. Stretch activities are equipment-free and available at Home, Gym, and Outdoor. Stretches may be added only to an option that already contains at least one eligible workout exercise and only when their combined duration fits within the remaining time. Stretches may target sore muscles because they are recovery activities, not workout exercises. `stretchReminder` is included when an option contains stretches and says, "Stretch gently and stop if you feel pain." Sum the exercise seconds and all stretch `totalSeconds`, then round the combined activity duration up to whole minutes when calculating `totalMinutes`.

`WorkoutGenerator.getRecoveryRecommendations(soreMuscles)` is a separate recovery-only helper for the workout flow. It returns `{ reminder, stretches }`, where `reminder` is "Stretch gently and stop if you feel pain." and `stretches` contains the two Recovery table stretches for each selected sore muscle, in table order. With an empty sore-muscle list, it returns a general cooldown using Standing Chest Opener, Standing Self-Hug Stretch, Supine Figure-Four Stretch, Supine Hamstring Stretch, and Straight-Knee Calf Stretch. It validates muscle names using the shared list and does not add a workout warm-up.

Each recovery stretch returned by the helper has this shape:

```js
{
  type: "stretch",
  name: "Standing Quad Stretch",
  muscleGroup: "quads",
  holdSeconds: 20,
  sides: 2,
  totalSeconds: 40,
  equipment: "None",
  locations: ["Home", "Gym", "Outdoor"]
}
```

`holdSeconds` is shown to the user as the hold for each side when `sides` is 2. Riley's workout flow calls `getRecoveryRecommendations(soreMuscles)` for the Recovery screen; the helper's reminder and stretch records are separate from the workout options.

## Platform and structure

_Owner: Riley Stout (rstout19)_

The app is a static web app hosted on GitHub Pages. `index.html` contains the page structure and screen containers; `inputs.js`, `exercises.js`, `generator.js`, and `workout.js` provide the input, exercise data, workout-generation, and workout-flow behavior. Load `exercises.js` before `generator.js`, then call `WorkoutFlow.mountFromGenerator` after both are loaded. Pass the generator's zero-to-three options directly to the workout flow; no option adapter is needed. The input flow passes the selected `soreMuscles` separately, and Recovery uses the generator's `getRecoveryRecommendations` helper. An empty options array shows a recovery-day recommendation with gentle stretches. The app requires no server-side component.

## Out of scope

_Owner: Riley Stout (rstout19)_

- Accounts, saved workout history, and tracking progress across days.
- Diagnosing injuries or medical conditions, assessing pain, or replacing advice from a qualified health professional.
- Calculating calories or personalized nutrition/macronutrient targets; the Done screen provides reminders only.
- Custom exercise creation or user-managed exercise libraries.

## Design review

_Agent review of spec.md, run Dec 2 (prompt in prompt-logs/knolldavis.md). No code was written for the review. To check the Calculations against real behavior, the agent ran the existing generator for every location × difficulty × time combination (54 combos) with four soreness patterns. The team fills in **Team decision** after discussing each item._

### Must decide (affect whether the app works)

| # | Problem found | Suggested improvement | Owner | Team decision |
| --- | --- | --- | --- | --- |
| D1 | Each exercise belongs to exactly **one** location, so a Gym user never gets push-ups, planks, or any bodyweight move, and Outdoor has only 17 of 65 exercises. | Let each exercise list every location it works in (e.g., Push-Up: Home, Gym, Outdoor). Update Calculations step 2. | Marcus | **Decided (Dec 2):** Exercises may list every suitable location. Home allows no equipment; Gym allows bodyweight or gym equipment; Outdoor allows bodyweight, walking/running, park benches, or steps. |
| D2 | Difficulty must match **exactly**. Intermediate and Advanced have only 5–6 exercises per location, so with back + core sore, **31 of 54** combos can't make 3 options; with legs sore, Outdoor + Intermediate fails at every time. | Let higher levels use exercises from lower levels and increase workout intensity at higher selected levels. | Marcus | **Decided (Dec 2):** Beginner uses Beginner exercises; Intermediate uses Beginner and Intermediate exercises; Advanced uses all three levels. Set counts are 2, 3, and 4 respectively; timed durations use 1×, 1.5×, and 2× listed minutes. Adjusted prescriptions are used for time limits. Soreness, location, and equipment filters still apply. |
| D3 | When fewer than 3 options can be made, the previous contract reports an error instead of giving the user a clear next step. | Show the valid options that are available and offer recovery stretches when options are limited or unavailable. Never relax user restrictions. | Marcus + Davis | **Decided (Dec 2):** Return and display up to 3 valid options without relaxing user restrictions. With 1 or 2 options, show them and recommend gentle stretches for the selected sore muscles. With none, recommend a recovery day with gentle stretches instead of an error. **Davis (Dec 2):** agreed, and added the note "No full workouts fit your choices. Try Gym or more time." for the no-options case (Screens). Riley shows it. |
| D4 | The 3 options are often nearly the same. Example (Home, Beginner, 30 min, sore quads + calves): A, B, and C share 6–7 of their 7–8 exercises. Across all combos with nothing sore, about half of option A also appears in B and C. | Prioritize flexible muscle-group themes, allow eligible cross-theme exercises or stretches when a theme is sparse, and minimize exercise overlap. | Marcus | **Decided (Dec 2):** Prioritize different themes from available non-sore muscle groups. Use other eligible non-sore exercises or full-body options when a specific theme is not possible. Timed stretches may supplement an option that has at least one eligible exercise; stretches alone do not create an option. Minimize repeated exercises between options when possible. Count prescribed stretch hold times toward the selected workout time. Shorter workouts are allowed when suitable activities are limited; all workout-exercise restrictions still apply. |
| D5 | Contradiction: Team workflow lists a **macro calculator** and **tracking across days** as stretch goals, but Out of scope excludes macronutrient targets and saved history. | Decide: out of scope for this version (simplest, given Dec 7), or in scope with written rules and inputs. Make the two sections agree. | Team | **Decided (Dec 2):** No macro calculator. Removed from Team workflow. Tracking across days: **not changing (team preference, Dec 2)**; it stays out of scope. |
| D6 | The actual recovery stretch names and hold times have not been chosen yet. | Fill in the two stretch names and hold times for each muscle group in the Recovery placeholder table. | Riley (+ Marcus for data) | **Completed (Dec 6-7):** Marcus added the approved 22 recovery stretches, hold times, and recommendation helper. Riley's flow consumes the helper and displays its recommendations. |
| D7 | The Exercise screen promises an image, but 0 of 65 exercises have one. | Decide: find free-to-use images, use simple drawings/icons, or omit images. | Team | **Decided (Dec 7):** Do not display images or image placeholders on workout or stretch screens. The generator's `image` field remains data only and is not rendered by the workout flow. |

### Should decide (affect quality and the grade)

| # | Problem found | Suggested improvement | Owner | Team decision |
| --- | --- | --- | --- | --- |
| D8 | Marking **core** sore removes 32 of 65 exercises, because core is listed on anything that uses it even a little. Same for glutes (30) and hamstrings (25). | Distinguish each exercise's primary and secondary muscles; use primary muscles for strict soreness filtering and treat secondary matches as a preference. | Marcus | **Decided (Dec 2):** Exclude exercises only when a selected sore muscle is primary. A sore secondary muscle does not exclude an exercise; prefer suitable alternatives without sore secondary muscles, but never let secondary soreness alone prevent workout generation. |
| D9 | Workouts can stack near-duplicates (Push-Up, Knee Push-Up, and Kneeling Triceps Push-Up in one workout), in data order. | Give similar variations a shared `exerciseFamily` and allow only one member of a family in each workout. | Marcus | **Decided (Dec 2):** Every exercise has an `exerciseFamily`; a workout may include at most one exercise from each family. Different options may use different variations from the same family. If unique eligible families are limited, return a shorter workout or fewer options rather than repeat a family. |
| D10 | Gender is collected but only changes the body figure; the generator doesn't use it. | Decide: keep it (figure only), drop it to save a screen, or use it for something specific. Update Inputs. | Davis | **Decided (Dec 2):** Keep gender so every user feels recognized (the app isn't just for men). It sets the body figure only. Davis updated Inputs. |
| D11 | Purpose is one sentence. The spec rubric weights it with the other sections (10 pts total). | Expand to 3–4 sentences: the problem, who has it, and what the app does differently. | Marcus | **Not changing (team preference, Dec 2).** |
| D12 | No device/screen size is stated. People will use it at a gym or outdoors on a phone. | Platform: say it must work on a phone-sized browser as well as a laptop. | Riley | **Not changing (team preference, Dec 2).** Davis's input screens are still tested at phone width (I17). |
| D13 | Back buttons: the spec doesn't say whether going back keeps choices (sore muscles, time). | Say that Back keeps choices and only Start over / New workout clears them. | Davis | **Decided (Dec 2):** Back keeps all choices; only Start over and New workout clear them. Davis updated Screens. |
| D14 | Workout time needs to account for warm-up without reducing the exercise time budget unpredictably. | Use recommended warm-up durations by location and selected workout length, subtract warm-up before selecting exercises, and include all time in the option total. | Marcus | **Decided (Dec 2):** Use the Home/Gym/Outdoor warm-up table in Calculations. Include warm-up within the selected duration and subtract it before calculating available exercise time. Warm-ups are light, workout-appropriate, and mindful of sore muscles; users may need additional time based on intensity. Recovery-only recommendations do not require a workout warm-up. Warm-up suggestions are now specified by location and omitted when their target muscles are sore. |
| D15 | No safety note for users who may be beginners and sore. | Add a one-line note on Start or Exercise: "Stop if you feel sharp pain." (Out of scope already says no medical advice.) | Davis | **Decided (Dec 2):** Approved. "Stop if you feel sharp pain." on Start and every Exercise screen. Davis updated Screens; Riley shows it on the Exercise screen. |

### Process note

Code for the generator and workout flow was written before this review. After the team decides, each owner should update their own spec sections **and** code to match, and record it in their own prompt log, so the history shows the team acted on the review.

## Validation plan

The cases below cover Riley's flow using real generator output. Assertions compare displayed values with the selected option and exercise records, not fixed workout or exercise names. Cases marked **[INTEGRATION]** require the corresponding app screens to be connected. The remaining team validation cases and final expected results are to be reviewed after the agent design review.

### Riley — Do the workout

| ID | Test / input | Expected result / how to verify | Dependency |
| --- | --- | --- | --- |
| R1 | Generate options for valid criteria (for example, 10 min, Home, Beginner, chest sore); select each returned option in turn. | Show the 1–3 valid choices returned with theme labels. Selecting a choice opens its first activity, and displayed details belong to that option. If none are returned, recommend a recovery day with gentle stretches instead of an error. | Generator |
| R2 | Inspect each option summary. | Each summary matches its generator record's `warmUpMinutes`, `totalMinutes`, activity count, and `equipment`; total time includes warm-up, exercise estimates, and any prescribed stretch hold times, is labeled in `min`, and does not exceed the selected time. | Generator |
| R3 | Inspect each exercise and timed stretch in order, including a record that contains an image URL. | Displayed names, muscles, equipment, prescriptions, and `Activity N of total` progress match the selected records. Timed durations are labeled in `min`. Exercise and stretch screens show their appropriate pain/safety reminders. No `img` elements or image placeholders appear, even when an exercise record has an image URL. | Generator |
| R4 | Click **Next** from the first and a middle activity. | Each click advances exactly one item in the selected option's ordered `exercises` array; progress and displayed fields update to match. | Generator |
| R5 | Click **Back** from the last, middle, and first activities. | From the last and middle activities, Back shows the immediately previous activity. From the first, Back returns to Pick a workout and clears the active selection; no negative position or stale activity appears. | Generator |
| R6 | Click **Next** from the last activity. | Recovery opens instead of showing an activity beyond the end of the selected list. Progress never exceeds the activity count. | Generator |
| R7 | Pass one or more sore muscles to the workout flow and open Recovery. | Recovery displays the generator helper's reminder and its two stretch records per selected sore group, matching `muscleGroup`, `holdSeconds`, and `sides`; per-side holds are labeled accordingly. | Input integration |
| R8 | Pass an empty sore-muscle list and open Recovery. | The helper's general five-stretch cooldown is shown with no sore-muscle-specific instructions. Each stretch hold is labeled in sec and per side when applicable. | Input integration |
| R9 | Click **Finish** on Recovery. | Done opens and shows congratulations plus nutrition/protein and hydration reminders. | Current |
| R10 | Click **New workout** on Done. | The host app returns to Start, and the previous option and exercise position are not retained in the new flow. Verify the navigation callback/event and host screen. | **[INTEGRATION]** |
| R11 | Try to mount the flow with invalid option or exercise data, a missing or empty `exerciseFamily`, a missing `primaryMuscles` or `secondaryMuscles` array, an empty primary list, overlapping lists, a missing sore-muscle list, or a muscle name outside the shared list. Also use criteria that yield 1, 2, or 0 valid workouts. | Invalid flow data is rejected before rendering. Each workout contains at most one exercise per family. Show 1 or 2 available workouts with a gentle-stretch recommendation (or a general cooldown if no muscles are sore); with 0 workouts, recommend a recovery day with gentle stretches instead of an error. Do not relax user restrictions. | Error handling |
| R12 | Select all eleven sore-muscle groups before generating a workout. | The workout flow is not opened; the input flow shows Rest Day instead. | **[INTEGRATION]** |
| R13 | Use a valid option where one option has a single activity. | **Next** from that activity opens Recovery, while **Back** returns to Pick a workout. Neither action displays an invalid activity position. | Generator edge case |
| R14 | Generate options when several non-sore themes are possible, then when only one theme or a small eligible exercise pool is available. | Prefer different themes and minimize repeated exercises when possible. When a theme is sparse, use other eligible non-sore exercises, a full-body option, or timed stretches with defined hold times when an eligible exercise is included. Do not create stretch-only options. All workout exercises still meet soreness, location, difficulty, equipment, and time limits; options may be shorter than the selected time. | Generator |
| R15 | Select a sore muscle that appears as primary for one exercise and secondary for another; then test a case where only exercises with a sore secondary muscle fit the other criteria. | Exclude the primary-match exercise. Allow the secondary-match exercise, prefer a suitable exercise without that secondary match when available, and still generate a workout when secondary overlap is the only suitable choice. | Generator |
| R16 | Generate workouts from a pool containing multiple variations in the same family and from a pool with too few unique families for three options. | Each workout contains at most one variation per family. Different options may use different variations from a family. If unique families are limited, return a shorter workout or fewer options instead of repeating a family. | Generator |
| R17 | Generate workouts for each location and selected duration in the warm-up table; separately test a higher-intensity case needing extra warm-up and a recovery-only recommendation. | Use the matching warm-up duration, return only location-appropriate `warmUpActivities` whose target muscles are not sore, subtract warm-up from activity time, and include the base and any additional warm-up in `totalMinutes` without exceeding the selected duration. A recovery-only recommendation has no workout warm-up. | Generator |
| R18 | Mount options with one or more tagged timed-stretch activities using the generator shape (`type`, `name`, `muscleGroup`, `holdSeconds`, `sides`, `totalSeconds`, `equipment`, `locations`). | Display the stretch name, target muscle group, hold time labeled in sec and per side when applicable, plus activity progress. It advances and returns with Back like an exercise; an option containing only stretches or missing its `stretchReminder` is rejected. | Generator contract |
| R19 | Mount zero options, then mount one and two options with sore muscles selected. Repeat the one-option case with no sore muscles selected. | With zero, show the no-workout message, a recovery-day recommendation, selected-muscle stretch suggestions, Back, and Finish. With one or two, show only the available options plus a stretch recommendation; when no muscles are sore, recommend a general cooldown. Back returns to workout details. | **[INTEGRATION]** |

**Results — Riley's cases (run Dec 7, 2026):**

- `node --test workout.test.js`: 9 / 9 pass. Covers the generator option/activity contract, 0–3 option state, selection and navigation boundaries, validation, recovery recommendations, and actual generated options.
- Riley's browser check (`tests/workout_flow_browser_check.py`): 20 / 20 pass for 0–3 options, warm-up suggestions, image-free exercise/stretch/Recovery screens, navigation, generator Recovery suggestions, Done, and no browser errors.
- Whole-app browser check (`tests/browser_check.py`): 36 / 36 pass against the updated generator, including the no-option Recovery path.

### Davis — Inputs (Start, Sore muscles, Rest Day, Workout details)

Each case is checked by clicking through the app in a browser. Hand-off cases are also checked by logging the object the input screens pass to the generator (Inputs → Hand-off to the generator) and comparing it with the expected values below.

| ID | Test / input | Expected result / how to verify | Dependency |
| --- | --- | --- | --- |
| I1 | Open the app and click **Next** without picking a gender. Then pick Male, then switch to Female. | Next does nothing (stays disabled) until a gender is picked. Only one gender is highlighted at a time; after switching, only Female is highlighted. | Inputs |
| I2 | Pick Male and go to Sore muscles; go back, pick Female, and go forward again. | Male shows the male body figure; Female shows the female figure. Same muscle groups are tappable on both. With identical other inputs, the hand-off is the same except `gender`. | Inputs |
| I3 | On Sore muscles, tap **only** the quads (front view), then go on and click **Generate workout**. | The selected list under the figure reads "quads" only. The hand-off has `soreMuscles` = quads and nothing else (no extra or missing muscles). | Inputs |
| I4 | Tap the quads twice. | The second tap un-selects them: quads are no longer highlighted, the list is empty, and the hand-off has an empty `soreMuscles` list. | Inputs |
| I5 | Tap calves on the front view, then switch to the back view. | Calves show as selected on the back view too (same muscle group). Switching views never adds or removes selections. Upper back, lower back, triceps, glutes, and hamstrings can only be tapped on the back view. | Inputs |
| I6 | Tap all 11 muscle groups and click **Next**. | Rest Day appears with rest, hydrate, and light stretching. Workout details and the generator are never reached. | Inputs |
| I7 | Tap 10 of the 11 muscle groups (any one left out) and click **Next**. | Workout details appears (not Rest Day). Boundary check: only all 11 triggers Rest Day. | Inputs |
| I8 | Tap no muscles and click **Next**, then **Generate workout**. | Next is allowed with nothing selected. The hand-off has an empty `soreMuscles` list. | Inputs |
| I9 | Arrive on Workout details and click **Generate workout** without changing anything. | Defaults are already selected: 30 min, Home, Beginner. The hand-off has `minutes` = 30, `location` = Home, `difficulty` = Beginner. | Inputs |
| I10 | Pick 45 min, Gym, Advanced; then click 10 min. | Only one choice per row is highlighted at a time. The hand-off has `minutes` = 10, `location` = Gym, `difficulty` = Advanced. | Inputs |
| I11 | Choose Female, sore chest + triceps, 45 min, Outdoor. Click **Back** from Workout details, then **Back** again to Start, then **Next** twice. Also click **Back** from Pick a workout. | Every earlier choice is still selected at each step (Female; chest + triceps; 45 min; Outdoor). Back never clears anything. | Inputs; **[INTEGRATION]** for Back from Pick a workout |
| I12 | Make choices, then click **Start over** on Rest Day. Separately, finish a workout and click **New workout** on Done. | Both return to Start with everything cleared: no gender, no sore muscles, and Workout details back to 30 min, Home, Beginner. | Inputs; **[INTEGRATION]** for New workout |
| I13 | Pick a combination where the generator can make only 1–2 workouts (find one with Marcus's generator tests). | Pick a workout shows exactly those 1–2 workouts (no filler options) plus a recommendation to do gentle stretches for the selected sore muscles. No restriction is loosened to make more. | **[INTEGRATION]** with generator |
| I14 | Pick a combination where **no** workout fits. | The app recommends a recovery day with gentle stretches and shows the note "No full workouts fit your choices. Try Gym or more time." No error message or blank screen. | **[INTEGRATION]** with generator |
| I15 | Tap each of the 11 muscle groups one at a time and check the hand-off each time. | Each name matches the shared list exactly (e.g., "upper back" with a space, lowercase). The generator never receives a name outside the 11. | Inputs |
| I16 | **Break it:** double-click **Generate workout** quickly; tap a muscle many times fast; click **Next** repeatedly on Start. | Only one set of options is created and only one screen change happens per click. After an even number of taps a muscle is un-selected, after an odd number it is selected. No skipped screens. | Inputs |
| I17 | **Break it:** open the app in a phone-sized browser window (about 375 px wide). | All of Davis's screens fit the width without sideways scrolling; every button and muscle region can be tapped. | Inputs |
| I18 | Look at the Start screen. | The safety note "Stop if you feel sharp pain." is visible. | Inputs |

**Results — Davis's cases (run Dec 7, 2026):**

- **Automated:** `node --test inputs.test.js` covers I1–I12, I15, I16 (14 tests, all pass). `tests/browser_check.py` clicks through the real page in a headless browser at phone size and covers I1–I12 and I14–I18 plus a full workout from Start to Done (36 checks).
- **First run:** 35 of 36 passed. The "no console errors" check failed because the browser asked for a missing `favicon.ico` (404). **Fix:** added an empty icon to `index.html`. **Rerun:** 36 of 36 pass, and all team tests still pass (exercises 3, generator 25, workout 8, inputs 14).
- **I13 was blocked, then passed (Dec 7, 08:40).** Until 08:04 the generator threw an error unless it could build exactly 3 workouts, so a 1–2 workout result never reached the screen. Marcus's update (0–3 options) and Riley's update (new exercise fields, 0–3 options) fixed that. `tests/i13_check.py`: male, every muscle sore except chest and triceps, 10 min, Home, Beginner → exactly 1 option plus "Recovery will include gentle stretches for your sore muscles", no errors. **PASS.**
- **Retest after teammates' 08:04–08:27 updates:** all team tests pass (exercises 7, generator 45, workout 9, inputs 14), `tests/browser_check.py` 36/36 (with Riley's I14 update: the no-workouts case now shows Riley's Recovery screen with the note). Davis's own "No full workouts fit" screen remains as a fallback if the generator ever throws an error.

### Marcus — Generator (exercise list and workout options)

_Drafted by the agent from Calculations steps 1–8 and the existing `generator.test.js`, so the design could be submitted on time. Marcus to confirm or adjust expected values._ Each case is checked by calling `generateWorkoutOptions` with the listed inputs (automated in `generator.test.js`) and inspecting every returned option.

| ID | Test / input | Expected result / how to verify | Dependency |
| --- | --- | --- | --- |
| G1 | Sore = quads; any location, difficulty, and time. | No exercise in any option has quads in `primaryMuscles`. | Generator |
| G2 | Sore = a muscle that some exercises list only as secondary (e.g., hamstrings). | Those exercises may still appear; a workout is still generated. Exercises without the sore secondary muscle are preferred when enough are available. | Generator |
| G3 | Location = Home, then Gym, then Outdoor. | Every exercise's `locations` includes the selected location. Home has no equipment; Gym can include bodyweight exercises (e.g., push-ups); Outdoor uses only bodyweight, walking/running, or bench/step equipment. | Generator |
| G4 | Difficulty = Beginner, then Intermediate, then Advanced (same other inputs). | Beginner uses only Beginner exercises; Intermediate uses Beginner + Intermediate (never Advanced); Advanced may use all three. | Generator |
| G5 | Same rep-based exercise at each difficulty; same timed exercise at each difficulty. | Rep-based shows 2, 3, then 4 sets with the same reps per set. Timed shows 1×, 1.5×, then 2× the listed minutes, rounded up to a whole min. | Generator |
| G6 | Duration math: an exercise listed as 3 sets of 10 reps at Intermediate; a per-side exercise. | 3 × 10 reps × 3 s + 2 rests × 60 s = 210 s → **4 min** (rounded up). Per-side reps count both sides. | Generator |
| G7 | Every combination of 3 locations × 3 difficulties × 6 times (54 runs), no muscles sore. | Every option's `totalMinutes` ≤ the selected time and includes the warm-up from the table (e.g., Gym + 30 min → `warmUpMinutes` = 5). | Generator |
| G8 | Inputs that make push-up variations eligible (e.g., Home, Beginner, 30 min, nothing sore). | No option contains two exercises with the same `exerciseFamily` (e.g., Push-Up and Knee Push-Up). | Generator |
| G9 | Home, Beginner, 30 min, sore quads + calves. | Up to 3 options with different theme labels when possible; no two options are identical. | Generator |
| G10 | A combination that allows only 1–2 workouts (find one by running G7 with heavy soreness). | Returns only those 1–2 options, never pads with extra options, and every exercise still passes G1, G3, and G4 (restrictions never relaxed). | Generator |
| G11 | A combination where no workout exercise is eligible (e.g., nearly every muscle sore, Home, Beginner, 10 min). | Returns an empty list with **no error**. Stretches alone never count as an option. | Generator |
| G12 | **Break it:** location "Beach", time 25, difficulty "Expert", sore muscle "neck", or missing criteria. | The generator rejects the input with a clear error message instead of returning options. (The input screens prevent these values, but the generator still checks.) | Generator |

## Team workflow

We split the work by feature, following the path a user takes through the app. Each person owns their spec sections, code file(s), and the validation tests for their feature. Each person commits and prompts from their own computer and GitHub account.

| Person | Feature | Spec sections | Code files | Stretch goal |
| --- | --- | --- | --- | --- |
| Davis Knoll (knolldavis) | Page and inputs: gender, body figure for sore muscles, time/location/difficulty, Generate button, Rest Day screen, fallback screen if the generator fails | Users, Screens, Inputs, Team workflow | `index.html`, `inputs.js`, `inputs.test.js`, `tests/browser_check.py` | Help others |
| Marcus Gutierrez (gutie10) | The brain: exercise list and the workout generator (avoid sore muscles, fit the time, make up to 3 themed options) | Purpose, Calculations | `exercises.js`, `generator.js` | Help others (macro calculator dropped, see D5) |
| Riley Stout (rstout19) | Do the workout: pick an option, one exercise at a time, recovery stretches, finish screen | Outputs, Platform and structure, Out of scope | `workout.js` | Tracking across days |

Everyone writes the validation tests for their own feature and their own contribution paragraph in the README.

**How we work apart:** The TA confirmed separate `.js` files are OK. `index.html` stays small (the page and empty screen containers) and each person codes in their own file, so we rarely edit the same lines. Each person builds with fake data first, then we connect the pieces. Pull before starting, push after every change that passes its tests, and post "starting X" / "done with X" in the group chat. Merge conflicts: the agent explains both versions and we approve before anything changes.

**Schedule** (everything due Mon Dec 7, 1:00 pm):

| Day | Goal |
| --- | --- |
| Wed Dec 2 | Everyone writes their spec sections |
| Thu Dec 3 | Agent design review, validation plan, submit spec.md; build the bare `index.html` skeleton |
| Fri Dec 4 | Each person builds their feature with fake data |
| Sat Dec 5 | Connect the pieces; run every validation test; fix failures |
| Sun Dec 6 | Buffer / catch-up |
| Mon Dec 7 | README + screenshots, final pushes, zip upload before 1:00 pm |
