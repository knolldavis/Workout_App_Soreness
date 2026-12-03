(function (global) {
  "use strict";

  const MUSCLE_GROUPS = new Set([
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

  const SAMPLE_EXERCISES = Object.freeze([
    Object.freeze({
      name: "Sample exercise 1",
      muscles: Object.freeze(["chest", "triceps", "shoulders"]),
      equipment: "None",
      location: "Home",
      difficulty: "Beginner",
      minutes: 3,
      setsReps: "3 sets of 10 reps",
      image: null,
    }),
    Object.freeze({
      name: "Sample exercise 2",
      muscles: Object.freeze(["core"]),
      equipment: "None",
      location: "Home",
      difficulty: "Beginner",
      minutes: 3,
      setsReps: "2 sets of 8 reps",
      image: null,
    }),
    Object.freeze({
      name: "Sample exercise 3",
      muscles: Object.freeze(["glutes"]),
      equipment: "None",
      location: "Home",
      difficulty: "Beginner",
      minutes: 5,
      setsReps: null,
      image: null,
    }),
  ]);

  // This local view model is only for the sample fixture, not the generator contract.
  const SAMPLE_OPTIONS = Object.freeze(
    ["A", "B", "C"].map((letter) =>
      Object.freeze({
        label: `Sample option ${letter}`,
        totalMinutes: 30,
        equipment: "No equipment",
        exercises: SAMPLE_EXERCISES,
      }),
    ),
  );
  const SAMPLE_SORE_MUSCLES = Object.freeze(["quads", "calves"]);

  function validateOptions(options) {
    if (!Array.isArray(options) || options.length !== 3) {
      throw new TypeError("Workout flow requires exactly three options.");
    }

    options.forEach((option, optionIndex) => {
      if (
        !option ||
        typeof option.label !== "string" ||
        option.label.trim() === "" ||
        !Number.isFinite(option.totalMinutes) ||
        option.totalMinutes <= 0 ||
        typeof option.equipment !== "string" ||
        !Array.isArray(option.exercises) ||
        option.exercises.length === 0
      ) {
        throw new TypeError(`Workout option ${optionIndex + 1} is incomplete.`);
      }

      option.exercises.forEach((exercise, exerciseIndex) => {
        if (
          !exercise ||
          typeof exercise.name !== "string" ||
          exercise.name.trim() === "" ||
          !Array.isArray(exercise.muscles) ||
          exercise.muscles.length === 0 ||
          !exercise.muscles.every((muscle) => MUSCLE_GROUPS.has(muscle)) ||
          typeof exercise.equipment !== "string" ||
          typeof exercise.location !== "string" ||
          typeof exercise.difficulty !== "string" ||
          (exercise.image != null && typeof exercise.image !== "string") ||
          (exercise.setsReps == null &&
            (!Number.isFinite(exercise.minutes) || exercise.minutes <= 0)) ||
          (exercise.setsReps != null &&
            (typeof exercise.setsReps !== "string" || exercise.setsReps.trim() === ""))
        ) {
          throw new TypeError(
            `Exercise ${exerciseIndex + 1} in option ${optionIndex + 1} is incomplete.`,
          );
        }
      });
    });
  }

  function createFlowState(options) {
    validateOptions(options);

    let screen = "options";
    let selectedOptionIndex = null;
    let exerciseIndex = 0;

    function requireScreen(expected) {
      if (screen !== expected) {
        throw new Error(`Cannot perform this action while on the ${screen} screen.`);
      }
    }

    return {
      getSnapshot() {
        return { screen, selectedOptionIndex, exerciseIndex };
      },
      selectOption(index) {
        requireScreen("options");
        if (!Number.isInteger(index) || index < 0 || index >= options.length) {
          throw new RangeError("Selected workout option does not exist.");
        }
        selectedOptionIndex = index;
        exerciseIndex = 0;
        screen = "exercise";
      },
      nextExercise() {
        requireScreen("exercise");
        const exercises = options[selectedOptionIndex].exercises;
        if (exerciseIndex + 1 < exercises.length) {
          exerciseIndex += 1;
        } else {
          screen = "recovery";
        }
      },
      previousExercise() {
        requireScreen("exercise");
        if (exerciseIndex === 0) {
          screen = "options";
          selectedOptionIndex = null;
        } else {
          exerciseIndex -= 1;
        }
      },
      finishRecovery() {
        requireScreen("recovery");
        screen = "done";
      },
      startOver() {
        screen = "options";
        selectedOptionIndex = null;
        exerciseIndex = 0;
      },
    };
  }

  function createElement(document, tagName, text, className) {
    const element = document.createElement(tagName);
    if (text != null) {
      element.textContent = text;
    }
    if (className) {
      element.className = className;
    }
    return element;
  }

  function createButton(document, label, onClick, className) {
    const button = createElement(document, "button", label, className);
    button.type = "button";
    button.addEventListener("click", onClick);
    return button;
  }

  function sendNavigationEvent(container, eventName) {
    const EventConstructor = container.ownerDocument.defaultView.CustomEvent;
    container.dispatchEvent(new EventConstructor(eventName, { bubbles: true }));
  }

  function mountWorkoutFlow(container, settings) {
    if (!container || typeof container.replaceChildren !== "function") {
      throw new TypeError("Provide a page element to mount the workout flow.");
    }
    if (!settings || !Array.isArray(settings.soreMuscles)) {
      throw new TypeError("Provide the selected sore-muscle list.");
    }
    if (!settings.soreMuscles.every((muscle) => MUSCLE_GROUPS.has(muscle))) {
      throw new TypeError("Sore muscles must use the shared muscle-group names.");
    }

    const options = settings.options;
    validateOptions(options);
    const soreMuscles = settings.soreMuscles.slice();
    const state = createFlowState(options);
    const document = container.ownerDocument;

    function renderOptions() {
      const section = createElement(document, "section", null, "workout-flow");
      section.setAttribute("aria-live", "polite");
      section.append(createElement(document, "h1", "Pick a workout"));
      section.append(
        createElement(
          document,
          "p",
          "Sample options only. Final workout options will come from the generator.",
          "workout-flow__sample-note",
        ),
      );
      section.append(
        createElement(
          document,
          "p",
          soreMuscles.length
            ? `Avoiding sore muscles: ${soreMuscles.join(", ")}`
            : "No sore muscles selected.",
        ),
      );

      const list = createElement(document, "div", null, "workout-flow__options");
      options.forEach((option, index) => {
        const button = createButton(
          document,
          null,
          () => {
            state.selectOption(index);
            render();
          },
          "workout-flow__option",
        );
        button.setAttribute("aria-label", `Choose ${option.label}`);
        button.append(createElement(document, "strong", option.label));
        button.append(
          createElement(
            document,
            "span",
            `${option.totalMinutes} min - ${option.exercises.length} exercises - Equipment needed: ${option.equipment}`,
          ),
        );
        list.append(button);
      });
      section.append(list);
      section.append(
        createButton(
          document,
          "Back",
          () => {
            if (typeof settings.onBackToDetails === "function") {
              settings.onBackToDetails();
            } else {
              sendNavigationEvent(container, "workout:back-to-details");
            }
          },
          "workout-flow__back",
        ),
      );
      return section;
    }

    function renderExercise(snapshot) {
      const option = options[snapshot.selectedOptionIndex];
      const exercise = option.exercises[snapshot.exerciseIndex];
      const section = createElement(document, "section", null, "workout-flow");
      section.setAttribute("aria-live", "polite");
      section.append(createElement(document, "h1", "Exercise"));
      section.append(
        createElement(
          document,
          "p",
          `Exercise ${snapshot.exerciseIndex + 1} of ${option.exercises.length}`,
          "workout-flow__progress",
        ),
      );

      if (exercise.image) {
        const image = createElement(document, "img");
        image.src = exercise.image;
        image.alt = `${exercise.name} image`;
        section.append(image);
      } else {
        const imagePlaceholder = createElement(
          document,
          "div",
          "Sample image placeholder",
          "workout-flow__image-placeholder",
        );
        imagePlaceholder.setAttribute("role", "img");
        imagePlaceholder.setAttribute(
          "aria-label",
          `Image placeholder for ${exercise.name}`,
        );
        section.append(imagePlaceholder);
      }

      section.append(createElement(document, "h2", exercise.name));
      section.append(
        createElement(
          document,
          "p",
          exercise.setsReps || `${exercise.minutes} min`,
          "workout-flow__prescription",
        ),
      );
      section.append(createElement(document, "p", `Equipment: ${exercise.equipment}`));
      section.append(
        createElement(document, "p", `Works: ${exercise.muscles.join(", ")}`),
      );

      const controls = createElement(document, "div", null, "workout-flow__controls");
      controls.append(
        createButton(
          document,
          "Back",
          () => {
            state.previousExercise();
            render();
          },
          "workout-flow__back",
        ),
      );
      controls.append(
        createButton(
          document,
          "Next",
          () => {
            state.nextExercise();
            render();
          },
          "workout-flow__next",
        ),
      );
      section.append(controls);
      return section;
    }

    function renderRecovery() {
      const section = createElement(document, "section", null, "workout-flow");
      section.setAttribute("aria-live", "polite");
      section.append(createElement(document, "h1", "Recovery"));
      if (soreMuscles.length > 0) {
        section.append(
          createElement(document, "p", `For sore muscles: ${soreMuscles.join(", ")}`),
        );
        const list = createElement(document, "ul", null, "workout-flow__recovery");
        soreMuscles.forEach((muscle) => {
          list.append(
            createElement(document, "li", `Sample gentle stretch for ${muscle}`),
          );
        });
        section.append(list);
      } else {
        section.append(
          createElement(document, "p", "Try a gentle full-body cooldown."),
        );
      }
      section.append(
        createButton(
          document,
          "Finish",
          () => {
            state.finishRecovery();
            render();
          },
          "workout-flow__finish",
        ),
      );
      return section;
    }

    function renderDone(snapshot) {
      const option = options[snapshot.selectedOptionIndex];
      const section = createElement(document, "section", null, "workout-flow");
      section.setAttribute("aria-live", "polite");
      section.append(createElement(document, "h1", "Great job!"));
      section.append(
        createElement(
          document,
          "p",
          `You finished a ${option.totalMinutes} min sample workout.`,
        ),
      );

      const reminders = createElement(document, "ul", null, "workout-flow__reminders");
      [
        "Include protein in a meal or snack.",
        "Drink water.",
        "Give your body time to recover.",
      ].forEach((reminder) => reminders.append(createElement(document, "li", reminder)));
      section.append(reminders);
      section.append(
        createButton(
          document,
          "New workout",
          () => {
            state.startOver();
            if (typeof settings.onNewWorkout === "function") {
              settings.onNewWorkout();
            } else {
              sendNavigationEvent(container, "workout:new-workout");
            }
          },
          "workout-flow__new-workout",
        ),
      );
      return section;
    }

    function render() {
      const snapshot = state.getSnapshot();
      let screen;
      if (snapshot.screen === "options") {
        screen = renderOptions();
      } else if (snapshot.screen === "exercise") {
        screen = renderExercise(snapshot);
      } else if (snapshot.screen === "recovery") {
        screen = renderRecovery();
      } else {
        screen = renderDone(snapshot);
      }
      container.replaceChildren(screen);
    }

    render();
    return { render, state };
  }

  function mountSampleWorkoutFlow(container, callbacks) {
    return mountWorkoutFlow(container, {
      options: SAMPLE_OPTIONS,
      soreMuscles: SAMPLE_SORE_MUSCLES,
      ...(callbacks || {}),
    });
  }

  const WorkoutFlow = Object.freeze({
    mount: mountWorkoutFlow,
    mountSample: mountSampleWorkoutFlow,
    createFlowState,
    sampleOptions: SAMPLE_OPTIONS,
  });

  if (typeof module !== "undefined" && module.exports) {
    module.exports = WorkoutFlow;
  }
  global.WorkoutFlow = WorkoutFlow;
})(typeof globalThis !== "undefined" ? globalThis : this);
