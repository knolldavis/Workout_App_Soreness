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

  function isValidLocations(locations) {
    return (
      Array.isArray(locations) &&
      locations.length > 0 &&
      locations.every((location) => ["Home", "Gym", "Outdoor"].includes(location))
    );
  }

  function validateStretchActivity(stretch) {
    if (
      !stretch ||
      stretch.type !== "stretch" ||
      typeof stretch.name !== "string" ||
      stretch.name.trim() === "" ||
      !MUSCLE_GROUPS.has(stretch.muscleGroup) ||
      !Number.isFinite(stretch.holdSeconds) ||
      stretch.holdSeconds <= 0 ||
      ![1, 2].includes(stretch.sides) ||
      stretch.totalSeconds !== stretch.holdSeconds * stretch.sides ||
      stretch.equipment !== "None" ||
      !isValidLocations(stretch.locations)
    ) {
      throw new TypeError("Recovery stretch data is incomplete.");
    }
  }

  function validateOptions(options) {
    if (!Array.isArray(options) || options.length > 3) {
      throw new TypeError("Workout flow requires an array of up to three options.");
    }

    options.forEach((option, optionIndex) => {
      if (
        !option ||
        typeof option.label !== "string" ||
        option.label.trim() === "" ||
        !Number.isFinite(option.warmUpMinutes) ||
        option.warmUpMinutes < 0 ||
        !Number.isFinite(option.totalMinutes) ||
        option.totalMinutes <= 0 ||
        option.totalMinutes < option.warmUpMinutes ||
        !Array.isArray(option.warmUpActivities) ||
        !option.warmUpActivities.every(
          (activity) => typeof activity === "string" && activity.trim() !== "",
        ) ||
        typeof option.equipment !== "string" ||
        !Array.isArray(option.exercises) ||
        option.exercises.length === 0 ||
        !option.exercises.some((activity) => activity && activity.type !== "stretch")
      ) {
        throw new TypeError(`Workout option ${optionIndex + 1} is incomplete.`);
      }

      const families = new Set();
      option.exercises.forEach((exercise, exerciseIndex) => {
        const invalidActivity = !exercise ||
          typeof exercise.name !== "string" ||
          exercise.name.trim() === "";

        if (invalidActivity) {
          throw new TypeError(
            `Activity ${exerciseIndex + 1} in option ${optionIndex + 1} is incomplete.`,
          );
        }

        if (exercise.type === "stretch") {
          validateStretchActivity(exercise);
          return;
        }

        const validMuscles = (muscles) =>
          Array.isArray(muscles) && muscles.every((muscle) => MUSCLE_GROUPS.has(muscle));
        if (
          typeof exercise.exerciseFamily !== "string" ||
          exercise.exerciseFamily.trim() === "" ||
          !validMuscles(exercise.primaryMuscles) ||
          exercise.primaryMuscles.length === 0 ||
          !validMuscles(exercise.secondaryMuscles) ||
          exercise.primaryMuscles.some((muscle) => exercise.secondaryMuscles.includes(muscle)) ||
          typeof exercise.equipment !== "string" ||
          !isValidLocations(exercise.locations) ||
          !["Beginner", "Intermediate", "Advanced"].includes(exercise.difficulty) ||
          !Object.prototype.hasOwnProperty.call(exercise, "image") ||
          (exercise.image != null && typeof exercise.image !== "string") ||
          !Object.prototype.hasOwnProperty.call(exercise, "minutes") ||
          (exercise.minutes !== null &&
            (!Number.isFinite(exercise.minutes) || exercise.minutes <= 0)) ||
          !Object.prototype.hasOwnProperty.call(exercise, "setsReps") ||
          (exercise.setsReps !== null &&
            (typeof exercise.setsReps !== "string" || exercise.setsReps.trim() === "")) ||
          (exercise.minutes === null && exercise.setsReps === null)
        ) {
          throw new TypeError(
            `Exercise ${exerciseIndex + 1} in option ${optionIndex + 1} is incomplete.`,
          );
        }
        if (families.has(exercise.exerciseFamily)) {
          throw new TypeError(`Workout option ${optionIndex + 1} repeats an exercise family.`);
        }
        families.add(exercise.exerciseFamily);
      });
      if (
        option.exercises.some((activity) => activity.type === "stretch") &&
        option.stretchReminder !== "Stretch gently and stop if you feel pain."
      ) {
        throw new TypeError(`Workout option ${optionIndex + 1} is missing its stretch reminder.`);
      }
    });
  }

  function createFlowState(options) {
    validateOptions(options);

    let screen = options.length === 0 ? "recovery" : "options";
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
    const generator = global.WorkoutGenerator;
    if (!generator || typeof generator.getRecoveryRecommendations !== "function") {
      throw new Error("Load exercises.js and generator.js before the workout flow.");
    }
    const recoveryRecommendations =
      generator.getRecoveryRecommendations(soreMuscles);
    if (
      !recoveryRecommendations ||
      typeof recoveryRecommendations.reminder !== "string" ||
      !Array.isArray(recoveryRecommendations.stretches)
    ) {
      throw new TypeError("Generator returned invalid recovery recommendations.");
    }
    recoveryRecommendations.stretches.forEach(validateStretchActivity);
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
          soreMuscles.length
            ? `Avoiding sore muscles: ${soreMuscles.join(", ")}`
            : "No sore muscles selected.",
        ),
      );

      if (options.length < 3) {
        const recommendation = soreMuscles.length > 0
          ? `Recovery will include gentle stretches for your sore muscles. ${recoveryRecommendations.reminder}`
          : `Recovery will include a general gentle cooldown. ${recoveryRecommendations.reminder}`;
        section.append(
          createElement(
            document,
            "p",
            `Only ${options.length} workout ${options.length === 1 ? "option fits" : "options fit"}. ${recommendation}`,
            "workout-flow__recovery-note",
          ),
        );
      }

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
            `${option.warmUpMinutes} min warm-up - ${option.totalMinutes} min total - ${option.exercises.length} activities - Equipment needed: ${option.equipment}`,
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
      const isStretch = exercise.type === "stretch";
      const section = createElement(document, "section", null, "workout-flow");
      section.setAttribute("aria-live", "polite");
      section.append(createElement(document, "h1", isStretch ? "Stretch" : "Exercise"));
      if (snapshot.exerciseIndex === 0) {
        if (option.warmUpMinutes > 0) {
          section.append(
            createElement(
              document,
              "p",
              `Before you begin: complete a light warm-up for ${option.warmUpMinutes} min.`,
              "workout-flow__warm-up",
            ),
          );
        }
        if (option.warmUpActivities.length > 0) {
          section.append(createElement(document, "p", "Suggested warm-up activities:"));
          const warmUpList = createElement(
            document,
            "ul",
            null,
            "workout-flow__warm-up-activities",
          );
          option.warmUpActivities.forEach((activity) =>
            warmUpList.append(createElement(document, "li", activity)),
          );
          section.append(warmUpList);
        } else {
          section.append(
            createElement(
              document,
              "p",
              "No suggested warm-up activities fit the sore muscles you selected.",
              "workout-flow__warm-up",
            ),
          );
        }
      }
      section.append(
        createElement(
          document,
          "p",
          `Activity ${snapshot.exerciseIndex + 1} of ${option.exercises.length}`,
          "workout-flow__progress",
        ),
      );

      if (!isStretch && exercise.image) {
        const image = createElement(document, "img");
        image.src = exercise.image;
        image.alt = `${exercise.name} image`;
        section.append(image);
      } else if (!isStretch) {
        const imagePlaceholder = createElement(
          document,
          "div",
          "Image not provided",
          "workout-flow__image-placeholder",
        );
        imagePlaceholder.setAttribute("role", "img");
        imagePlaceholder.setAttribute(
          "aria-label",
          `No image provided for ${exercise.name}`,
        );
        section.append(imagePlaceholder);
      }

      section.append(createElement(document, "h2", exercise.name));
      if (isStretch) {
        const sideNote = exercise.sides === 2 ? " per side" : "";
        section.append(
          createElement(
            document,
            "p",
            `Hold for ${exercise.holdSeconds} sec${sideNote}`,
            "workout-flow__prescription",
          ),
        );
        section.append(
          createElement(document, "p", `Muscle group: ${exercise.muscleGroup}`),
        );
      } else {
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
          createElement(
            document,
            "p",
            `Primary muscles: ${exercise.primaryMuscles.join(", ")}`,
          ),
        );
        if (Array.isArray(exercise.secondaryMuscles) &&
            exercise.secondaryMuscles.length > 0) {
          section.append(
            createElement(
              document,
              "p",
              `Secondary muscles: ${exercise.secondaryMuscles.join(", ")}`,
            ),
          );
        }
      }
      if (option.stretchReminder) {
        section.append(
          createElement(document, "p", option.stretchReminder, "workout-flow__safety"),
        );
      }
      section.append(
        createElement(
          document,
          "p",
          isStretch
            ? "Do not bounce or force a stretch. Stop if you feel sharp pain."
            : "Skip any exercise that causes pain. Stop if you feel sharp pain.",
          "workout-flow__safety",
        ),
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
      if (options.length === 0) {
        section.append(
          createElement(
            document,
            "p",
            "No full workouts fit your choices. Try Gym or more time.",
            "workout-flow__recovery-note",
          ),
        );
        section.append(createElement(document, "p", "Take a recovery day. Rest and hydrate."));
      } else {
        section.append(
          createElement(
            document,
            "p",
            soreMuscles.length > 0
              ? "Choose a gentle stretch for each sore muscle group. Hold only to a comfortable stretch."
              : "Try a general gentle cooldown.",
          ),
        );
      }
      if (recoveryRecommendations.stretches.length > 0) {
        section.append(
          createElement(
            document,
            "p",
            soreMuscles.length > 0
              ? `For sore muscles: ${soreMuscles.join(", ")}`
              : "General cooldown stretches:",
          ),
        );
        const list = createElement(document, "ul", null, "workout-flow__recovery-stretches");
        recoveryRecommendations.stretches.forEach((stretch) => {
          const sideNote = stretch.sides === 2 ? " per side" : "";
          list.append(
            createElement(
              document,
              "li",
              `${stretch.muscleGroup}: ${stretch.name}; hold for ${stretch.holdSeconds} sec${sideNote}.`,
            ),
          );
        });
        section.append(list);
      }
      section.append(
        createElement(
          document,
          "p",
          recoveryRecommendations.reminder,
          "workout-flow__safety",
        ),
      );
      if (options.length === 0) {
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
          option
            ? `You finished a ${option.totalMinutes} min workout.`
            : "You finished your recovery session.",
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

  function mountFromGenerator(container, criteria, callbacks) {
    const generator = global.WorkoutGenerator;
    if (!generator || typeof generator.generateWorkoutOptions !== "function") {
      throw new Error("Load exercises.js and generator.js before the workout flow.");
    }
    if (!criteria || typeof criteria !== "object") {
      throw new TypeError("Provide workout criteria to generate options.");
    }

    const options = generator.generateWorkoutOptions(criteria);
    return mountWorkoutFlow(container, {
      options,
      soreMuscles: criteria.soreMuscles,
      ...(callbacks || {}),
    });
  }

  const WorkoutFlow = Object.freeze({
    mount: mountWorkoutFlow,
    mountFromGenerator,
    createFlowState,
  });

  if (typeof module !== "undefined" && module.exports) {
    module.exports = WorkoutFlow;
  }
  global.WorkoutFlow = WorkoutFlow;
})(typeof globalThis !== "undefined" ? globalThis : this);
