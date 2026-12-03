(function (global) {
  "use strict";

  let exercises = [];
  if (typeof module !== "undefined" && module.exports) {
    exercises = require("./exercises.js").exercises;
  } else if (global.ExerciseData) {
    exercises = global.ExerciseData.exercises;
  }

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
  const LOCATIONS = new Set(["Home", "Gym", "Outdoor"]);
  const DIFFICULTIES = new Set(["Beginner", "Intermediate", "Advanced"]);
  const AVAILABLE_TIMES = new Set([10, 15, 20, 30, 45, 60]);
  const SECONDS_PER_REP = 3;
  const REST_BETWEEN_SETS_SECONDS = 60;

  function filterExercisesBySoreMuscles(soreMuscles) {
    if (!Array.isArray(soreMuscles)) {
      throw new TypeError("Sore muscles must be a list.");
    }
    if (!soreMuscles.every((muscle) => MUSCLE_GROUPS.has(muscle))) {
      throw new TypeError("Sore muscles must use the shared muscle-group names.");
    }

    const soreMuscleSet = new Set(soreMuscles);
    return exercises.filter(
      (exercise) =>
        !exercise.muscles.some((muscle) => soreMuscleSet.has(muscle)),
    );
  }

  function filterExercisesByLocation(location) {
    if (!LOCATIONS.has(location)) {
      throw new TypeError("Location must be Home, Gym, or Outdoor.");
    }
    return exercises.filter((exercise) => exercise.location === location);
  }

  function filterExercisesByDifficulty(difficulty) {
    if (!DIFFICULTIES.has(difficulty)) {
      throw new TypeError(
        "Difficulty must be Beginner, Intermediate, or Advanced.",
      );
    }
    return exercises.filter(
      (exercise) => exercise.difficulty === difficulty,
    );
  }

  function calculateExerciseDuration(exercise) {
    if (!exercise || typeof exercise !== "object") {
      throw new TypeError("Provide an exercise to estimate.");
    }
    if (Number.isFinite(exercise.minutes) && exercise.minutes > 0) {
      return exercise.minutes;
    }
    if (typeof exercise.setsReps !== "string") {
      throw new TypeError("Exercise must have minutes or a sets-and-reps value.");
    }

    const match = exercise.setsReps.match(
      /^(\d+)\s+sets?\s+of\s+(\d+)\s+reps?(?:\s+per\s+side)?$/i,
    );
    if (!match) {
      throw new TypeError("Exercise sets and reps must use the supported format.");
    }

    const sets = Number(match[1]);
    const reps = Number(match[2]);
    const repsPerSet = /per side$/i.test(exercise.setsReps) ? reps * 2 : reps;
    const totalSeconds =
      sets * repsPerSet * SECONDS_PER_REP +
      (sets - 1) * REST_BETWEEN_SETS_SECONDS;
    return Math.ceil(totalSeconds / 60);
  }

  function filterExercisesByAvailableTime(minutes) {
    if (!AVAILABLE_TIMES.has(minutes)) {
      throw new TypeError("Available time must be 10, 15, 20, 30, 45, or 60 min.");
    }
    return exercises.filter(
      (exercise) => calculateExerciseDuration(exercise) <= minutes,
    );
  }

  function filterExercises(criteria) {
    if (!criteria || typeof criteria !== "object") {
      throw new TypeError("Provide soreness, location, difficulty, and time criteria.");
    }

    const matchingExercises = [
      filterExercisesBySoreMuscles(criteria.soreMuscles),
      filterExercisesByLocation(criteria.location),
      filterExercisesByDifficulty(criteria.difficulty),
      filterExercisesByAvailableTime(criteria.minutes),
    ].map((matches) => new Set(matches));

    return exercises.filter((exercise) =>
      matchingExercises.every((matches) => matches.has(exercise)),
    );
  }

  function findBestWorkouts(criteria, maxOptions) {
    const candidates = filterExercises(criteria);
    const combinationsByMinutes = Array.from(
      { length: criteria.minutes + 1 },
      () => [],
    );
    combinationsByMinutes[0] = [[]];

    candidates.forEach((exercise) => {
      const duration = calculateExerciseDuration(exercise);
      for (let minutes = criteria.minutes; minutes >= duration; minutes -= 1) {
        const combinations = combinationsByMinutes[minutes - duration];
        combinations.forEach((combination) => {
          const nextCombination = [...combination, exercise];
          const current = combinationsByMinutes[minutes];
          if (current.length < maxOptions) {
            current.push(nextCombination);
          }
        });
      }
    });

    const workouts = [];
    for (
      let minutes = criteria.minutes;
      minutes > 0 && workouts.length < maxOptions;
      minutes -= 1
    ) {
      combinationsByMinutes[minutes].forEach((combination) => {
        if (workouts.length < maxOptions) {
          workouts.push({ exercises: combination, totalMinutes: minutes });
        }
      });
    }

    return workouts;
  }

  function buildWorkout(criteria) {
    const workouts = findBestWorkouts(criteria, 1);
    if (workouts.length === 0) {
      throw new Error("No exercises fit the selected criteria and time limit.");
    }
    return workouts[0];
  }

  function generateWorkoutOptions(criteria) {
    const workouts = findBestWorkouts(criteria, 3);
    if (workouts.length !== 3) {
      throw new Error(
        "Cannot create three distinct workout options for the selected criteria.",
      );
    }

    return workouts.map((workout, index) => {
      const equipment = [
        ...new Set(
          workout.exercises
            .map((exercise) => exercise.equipment)
            .filter((item) => item !== "None"),
        ),
      ];

      return {
        label: `Workout ${String.fromCharCode(65 + index)}`,
        totalMinutes: workout.totalMinutes,
        equipment: equipment.length > 0 ? equipment.join(", ") : "No equipment",
        exercises: workout.exercises,
      };
    });
  }

  const WorkoutGenerator = Object.freeze({
    filterExercisesBySoreMuscles,
    filterExercisesByLocation,
    filterExercisesByDifficulty,
    calculateExerciseDuration,
    filterExercisesByAvailableTime,
    filterExercises,
    buildWorkout,
    generateWorkoutOptions,
  });

  if (typeof module !== "undefined" && module.exports) {
    module.exports = WorkoutGenerator;
  }
  global.WorkoutGenerator = WorkoutGenerator;
})(typeof globalThis !== "undefined" ? globalThis : this);
