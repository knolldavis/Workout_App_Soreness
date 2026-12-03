(function (global) {
  "use strict";

  const EXERCISES = Object.freeze([
    Object.freeze({
      name: "Push-Up",
      muscles: Object.freeze(["chest", "triceps", "shoulders"]),
      equipment: "None",
      location: "Home",
      difficulty: "Beginner",
      minutes: null,
      setsReps: "3 sets of 10 reps",
      image: null,
    }),
    Object.freeze({
      name: "Bodyweight Squat",
      muscles: Object.freeze(["quads", "glutes", "hamstrings"]),
      equipment: "None",
      location: "Home",
      difficulty: "Beginner",
      minutes: null,
      setsReps: "3 sets of 12 reps",
      image: null,
    }),
    Object.freeze({
      name: "Bent-Over Dumbbell Row",
      muscles: Object.freeze(["upper back", "biceps", "lower back"]),
      equipment: "Dumbbells",
      location: "Gym",
      difficulty: "Intermediate",
      minutes: null,
      setsReps: "3 sets of 10 reps",
      image: null,
    }),
    Object.freeze({
      name: "Glute Bridge",
      muscles: Object.freeze(["glutes", "hamstrings", "core"]),
      equipment: "None",
      location: "Home",
      difficulty: "Beginner",
      minutes: null,
      setsReps: "3 sets of 12 reps",
      image: null,
    }),
    Object.freeze({
      name: "Bird-Dog",
      muscles: Object.freeze(["core", "lower back", "glutes"]),
      equipment: "None",
      location: "Home",
      difficulty: "Beginner",
      minutes: 3,
      setsReps: null,
      image: null,
    }),
  ]);

  const ExerciseData = Object.freeze({
    exercises: EXERCISES,
  });

  if (typeof module !== "undefined" && module.exports) {
    module.exports = ExerciseData;
  }
  global.ExerciseData = ExerciseData;
})(typeof globalThis !== "undefined" ? globalThis : this);
