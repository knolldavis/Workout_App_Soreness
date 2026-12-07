// inputs.js — Davis Knoll (knolldavis)
// The input screens: Start (gender), Sore muscles (body figure), Rest Day,
// and Workout details (time, location, difficulty). When the user clicks
// "Generate workout", this file hands the choices to Marcus's generator and
// Riley's workout flow.
(function (global) {
  "use strict";

  // ---------------------------------------------------------------------
  // 1. The choices the user can make (must match spec.md → Inputs)
  // ---------------------------------------------------------------------
  const MUSCLE_GROUPS = Object.freeze([
    "chest",
    "shoulders",
    "biceps",
    "triceps",
    "upper back",
    "lower back",
    "core",
    "glutes",
    "quads",
    "hamstrings",
    "calves",
  ]);
  const GENDERS = Object.freeze(["Male", "Female"]);
  const TIMES = Object.freeze([10, 15, 20, 30, 45, 60]); // minutes
  const LOCATIONS = Object.freeze(["Home", "Gym", "Outdoor"]);
  const DIFFICULTIES = Object.freeze(["Beginner", "Intermediate", "Advanced"]);
  const DEFAULTS = Object.freeze({ minutes: 30, location: "Home", difficulty: "Beginner" });

  // ---------------------------------------------------------------------
  // 2. The input "state": which screen is showing and what the user chose.
  //    This part has no drawing code, so it can be tested on its own
  //    (see inputs.test.js).
  // ---------------------------------------------------------------------
  function freshChoices() {
    return {
      screen: "start", // start | sore | rest | details | workout | nofit
      gender: null,
      view: "front", // which side of the body figure is showing
      sore: new Set(),
      minutes: DEFAULTS.minutes,
      location: DEFAULTS.location,
      difficulty: DEFAULTS.difficulty,
    };
  }

  function requireOneOf(value, allowed, what) {
    if (!allowed.includes(value)) {
      throw new TypeError(`${what} must be one of: ${allowed.join(", ")}.`);
    }
  }

  function createInputState() {
    let s = freshChoices();

    return {
      getSnapshot() {
        return {
          screen: s.screen,
          gender: s.gender,
          view: s.view,
          soreMuscles: MUSCLE_GROUPS.filter((m) => s.sore.has(m)),
          minutes: s.minutes,
          location: s.location,
          difficulty: s.difficulty,
        };
      },

      // --- Start screen
      pickGender(gender) {
        requireOneOf(gender, GENDERS, "Gender");
        s.gender = gender;
      },
      canLeaveStart() {
        return s.gender !== null;
      },

      // --- Sore muscles screen
      setView(view) {
        requireOneOf(view, ["front", "back"], "View");
        s.view = view; // switching views never changes what is selected
      },
      toggleMuscle(muscle) {
        requireOneOf(muscle, MUSCLE_GROUPS, "Muscle group");
        if (s.sore.has(muscle)) {
          s.sore.delete(muscle); // second tap un-selects
        } else {
          s.sore.add(muscle);
        }
      },
      isAllSore() {
        return s.sore.size === MUSCLE_GROUPS.length; // only all 11 means Rest Day
      },

      // --- Workout details screen
      setMinutes(minutes) {
        requireOneOf(minutes, TIMES, "Time");
        s.minutes = minutes;
      },
      setLocation(location) {
        requireOneOf(location, LOCATIONS, "Location");
        s.location = location;
      },
      setDifficulty(difficulty) {
        requireOneOf(difficulty, DIFFICULTIES, "Difficulty");
        s.difficulty = difficulty;
      },

      // --- Moving between screens. Back never clears choices.
      goNext() {
        if (s.screen === "start" && this.canLeaveStart()) {
          s.screen = "sore";
        } else if (s.screen === "sore") {
          s.screen = this.isAllSore() ? "rest" : "details";
        }
      },
      goBack() {
        if (s.screen === "sore") s.screen = "start";
        else if (s.screen === "details" || s.screen === "rest") s.screen = "sore";
        else if (s.screen === "workout" || s.screen === "nofit") s.screen = "details";
      },
      showWorkout() {
        s.screen = "workout";
      },
      showNoFit() {
        s.screen = "nofit";
      },
      // "Start over" (Rest Day) and "New workout" (Done) are the only resets.
      startOver() {
        s = freshChoices();
      },

      // --- The hand-off to the generator (spec.md → Inputs → Hand-off)
      buildCriteria() {
        return {
          gender: s.gender,
          soreMuscles: MUSCLE_GROUPS.filter((m) => s.sore.has(m)),
          minutes: s.minutes,
          location: s.location,
          difficulty: s.difficulty,
        };
      },
    };
  }

  // ---------------------------------------------------------------------
  // 3. Body figure layout. Each muscle group is a real button placed over
  //    the figure (left, top, width, height in px inside a 220 x 340 box).
  //    The male and female figures have different proportions so every
  //    user sees a figure that represents them.
  // ---------------------------------------------------------------------
  const r = (muscle, l, t, w, h) => ({ muscle, l, t, w, h });
  const FIGURES = {
    Male: {
      decor: [
        { cls: "figure__head", l: 90, t: 2, w: 40, h: 40 },
        { cls: "", l: 22, t: 138, w: 20, h: 56 },
        { cls: "", l: 178, t: 138, w: 20, h: 56 },
      ],
      front: [
        r("shoulders", 50, 48, 120, 24), r("chest", 67, 76, 86, 42), r("core", 75, 122, 70, 56),
        r("biceps", 26, 76, 22, 58), r("biceps", 172, 76, 22, 58),
        r("quads", 72, 184, 33, 76), r("quads", 115, 184, 33, 76),
        r("calves", 76, 266, 25, 66), r("calves", 119, 266, 25, 66),
      ],
      back: [
        r("upper back", 56, 48, 108, 68), r("lower back", 75, 120, 70, 32), r("glutes", 72, 156, 76, 30),
        r("triceps", 26, 76, 22, 58), r("triceps", 172, 76, 22, 58),
        r("hamstrings", 72, 190, 33, 72), r("hamstrings", 115, 190, 33, 72),
        r("calves", 76, 266, 25, 66), r("calves", 119, 266, 25, 66),
      ],
    },
    Female: {
      decor: [
        { cls: "figure__head", l: 84, t: 0, w: 52, h: 46 }, // head with hair
        { cls: "", l: 32, t: 134, w: 18, h: 52 },
        { cls: "", l: 170, t: 134, w: 18, h: 52 },
      ],
      front: [
        r("shoulders", 58, 50, 104, 22), r("chest", 72, 76, 76, 40), r("core", 78, 120, 64, 50),
        r("biceps", 36, 76, 20, 54), r("biceps", 164, 76, 20, 54),
        r("quads", 68, 176, 36, 82), r("quads", 116, 176, 36, 82),
        r("calves", 74, 264, 26, 66), r("calves", 120, 264, 26, 66),
      ],
      back: [
        r("upper back", 64, 50, 92, 62), r("lower back", 78, 116, 64, 30), r("glutes", 66, 150, 88, 34),
        r("triceps", 36, 76, 20, 54), r("triceps", 164, 76, 20, 54),
        r("hamstrings", 68, 188, 36, 72), r("hamstrings", 116, 188, 36, 72),
        r("calves", 74, 264, 26, 66), r("calves", 120, 264, 26, 66),
      ],
    },
  };

  // ---------------------------------------------------------------------
  // 4. Drawing the screens in the browser
  // ---------------------------------------------------------------------
  function mountApp(document) {
    const inputRoot = document.getElementById("input-screens");
    const workoutRoot = document.getElementById("workout-screens");
    const state = createInputState();

    // Small helpers so each screen reads like a list of its parts.
    function el(tag, className, text) {
      const node = document.createElement(tag);
      if (className) node.className = className;
      if (text != null) node.textContent = text;
      return node;
    }
    function button(label, onClick, className) {
      const b = el("button", className, label);
      b.type = "button";
      b.addEventListener("click", onClick);
      return b;
    }
    function choice(label, selected, onClick) {
      const b = button(label, onClick, "choice");
      b.setAttribute("aria-pressed", selected ? "true" : "false");
      return b;
    }
    function choiceRow(values, current, labelFor, onPick, twoColumns) {
      const row = el("div", twoColumns ? "choice-grid choice-grid--two" : "choice-grid");
      values.forEach((v) => {
        row.append(choice(labelFor(v), v === current, () => { onPick(v); render(); }));
      });
      return row;
    }
    function heading(text) {
      const h = el("h1", null, text);
      h.tabIndex = -1; // lets us move keyboard/screen-reader focus to the new screen
      return h;
    }
    function controls(...buttons) {
      const row = el("div", "controls");
      row.append(...buttons);
      return row;
    }
    const SAFETY = "Stop if you feel sharp pain.";

    // --- Screen 1: Start
    function startScreen(snap) {
      const next = button("Next", () => { state.goNext(); render(); }, "primary");
      next.disabled = !state.canLeaveStart();
      return [
        heading("A workout that works around your sore muscles."),
        el("p", "lead", "Tell us where you're sore and how much time you have. We'll build a workout that gives those muscles a break."),
        el("p", "label", "I am:"),
        choiceRow(GENDERS, snap.gender, (g) => g, (g) => state.pickGender(g), true),
        el("p", "safety", SAFETY),
        controls(next),
      ];
    }

    // --- Screen 2: Sore muscles
    function soreScreen(snap) {
      const figure = FIGURES[snap.gender || "Male"];
      const box = el("div", "figure");
      box.setAttribute("aria-label", `${snap.gender || "Male"} body figure, ${snap.view} view`);
      figure.decor.forEach((d) => {
        const part = el("div", `figure__part ${d.cls}`);
        part.setAttribute("aria-hidden", "true");
        Object.assign(part.style, { left: `${d.l}px`, top: `${d.t}px`, width: `${d.w}px`, height: `${d.h}px` });
        box.append(part);
      });
      figure[snap.view].forEach((reg) => {
        const sore = snap.soreMuscles.includes(reg.muscle);
        const b = button("", () => { state.toggleMuscle(reg.muscle); render(); }, "region");
        b.setAttribute("aria-label", reg.muscle);
        b.setAttribute("aria-pressed", sore ? "true" : "false");
        b.title = reg.muscle;
        b.dataset.muscle = reg.muscle;
        Object.assign(b.style, { left: `${reg.l}px`, top: `${reg.t}px`, width: `${reg.w}px`, height: `${reg.h}px` });
        box.append(b);
      });
      const list = el(
        "p",
        snap.soreMuscles.length ? "sore-list sore-list--some" : "sore-list",
        `Sore: ${snap.soreMuscles.length ? snap.soreMuscles.join(", ") : "none yet"}`,
      );
      list.id = "sore-list";
      const otherSide = snap.view === "front"
        ? "Switch to Back for upper back, lower back, triceps, glutes, and hamstrings."
        : "Switch to Front for chest, shoulders, biceps, core, and quads.";
      return [
        heading("Where are you sore?"),
        el("p", "lead", "Tap the sore muscles. Tap again to undo."),
        choiceRow(["front", "back"], snap.view, (v) => (v === "front" ? "Front" : "Back"), (v) => state.setView(v), true),
        box,
        list,
        el("p", "hint", otherSide),
        controls(
          button("Back", () => { state.goBack(); render(); }),
          button("Next", () => { state.goNext(); render(); }, "primary"),
        ),
      ];
    }

    // --- Screen 2b: Rest Day (every muscle is sore)
    function card(title, text) {
      const c = el("div", "card");
      c.append(el("strong", null, title), el("span", null, text));
      return c;
    }
    function restScreen() {
      return [
        heading("Everything's sore."),
        el("p", "lead", "Today is a rest day. Your muscles rebuild while they recover."),
        card("Rest", "Take it easy and skip the hard workout today."),
        card("Hydrate", "Keep a water bottle with you through the day."),
        card("Light stretching", "Gentle stretches, never to the point of pain."),
        controls(button("Start over", () => { state.startOver(); render(); }, "primary")),
      ];
    }

    // --- Screen 3: Workout details
    function detailsScreen(snap) {
      return [
        heading("Your workout"),
        el("p", "label", "Time available (min)"),
        choiceRow(TIMES, snap.minutes, (m) => `${m} min`, (m) => state.setMinutes(m)),
        el("p", "hint", "30 min is picked unless you choose another time."),
        el("p", "label", "Location"),
        choiceRow(LOCATIONS, snap.location, (l) => l, (l) => state.setLocation(l)),
        el("p", "label", "Difficulty"),
        choiceRow(DIFFICULTIES, snap.difficulty, (d) => d, (d) => state.setDifficulty(d)),
        controls(
          button("Back", () => { state.goBack(); render(); }),
          button("Generate workout", generate, "primary"),
        ),
      ];
    }

    // --- No workout fits (spec.md → Screens, row 4 and D3)
    function noFitScreen(snap) {
      const sore = snap.soreMuscles.length ? ` for your ${snap.soreMuscles.join(", ")}` : "";
      return [
        heading("No full workouts fit your choices."),
        el("p", "lead", "Try Gym or more time."),
        el("p", null, `Or take a recovery day: rest, hydrate, and do gentle stretches${sore}.`),
        card("Rest", "Give your muscles a day to rebuild."),
        card("Hydrate", "Keep a water bottle with you through the day."),
        card("Gentle stretching", "Hold each stretch 20–30 sec. Never stretch to the point of pain."),
        controls(
          button("Change choices", () => { state.goBack(); render(); }, "primary"),
          button("Start over", () => { state.startOver(); render(); }),
        ),
      ];
    }

    // --- Generate: hand the choices to Marcus's generator and Riley's workout flow
    function generate() {
      const criteria = state.buildCriteria();
      try {
        global.WorkoutFlow.mountFromGenerator(workoutRoot, criteria, {
          onBackToDetails() { state.goBack(); render(); },
          onNewWorkout() { state.startOver(); render(); },
        });
        state.showWorkout();
      } catch (error) {
        // The generator could not build workouts for these choices.
        console.warn("Generator could not build workouts:", error.message);
        state.showNoFit();
      }
      render();
    }

    // --- Show whichever screen the state says
    const SCREENS = { start: startScreen, sore: soreScreen, rest: restScreen, details: detailsScreen, nofit: noFitScreen };
    let lastScreen = null;
    function render() {
      const snap = state.getSnapshot();
      const showingWorkout = snap.screen === "workout";
      inputRoot.hidden = showingWorkout;
      workoutRoot.hidden = !showingWorkout;
      if (!showingWorkout) {
        inputRoot.replaceChildren(...SCREENS[snap.screen](snap));
        inputRoot.dataset.screen = snap.screen;
        if (snap.screen !== lastScreen && lastScreen !== null) {
          inputRoot.querySelector("h1").focus();
          if (global.scrollTo) global.scrollTo(0, 0);
        }
      }
      // When showingWorkout is true, Riley's workout flow draws its own screens.
      lastScreen = snap.screen;
    }

    render();
    return { state, render };
  }

  const InputFlow = Object.freeze({
    MUSCLE_GROUPS,
    GENDERS,
    TIMES,
    LOCATIONS,
    DIFFICULTIES,
    DEFAULTS,
    FIGURES,
    createInputState,
    mountApp,
  });

  // Start the app when this file runs in a browser.
  if (global.document && global.document.getElementById("input-screens")) {
    global.InputFlowApp = mountApp(global.document);
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = InputFlow;
  }
  global.InputFlow = InputFlow;
})(typeof globalThis !== "undefined" ? globalThis : this);
