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

  const WorkoutGenerator = Object.freeze({
    filterExercisesBySoreMuscles,
    filterExercisesByLocation,
    filterExercisesByDifficulty,
  });

  if (typeof module !== "undefined" && module.exports) {
    module.exports = WorkoutGenerator;
  }
  global.WorkoutGenerator = WorkoutGenerator;
})(typeof globalThis !== "undefined" ? globalThis : this);
