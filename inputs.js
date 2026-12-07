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

  const InputFlow = Object.freeze({
    MUSCLE_GROUPS,
    GENDERS,
    TIMES,
    LOCATIONS,
    DIFFICULTIES,
    DEFAULTS,
    createInputState,
  });

  if (typeof module !== "undefined" && module.exports) {
    module.exports = InputFlow;
  }
  global.InputFlow = InputFlow;
})(typeof globalThis !== "undefined" ? globalThis : this);
