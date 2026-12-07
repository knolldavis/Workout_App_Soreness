(function (global) {
  "use strict";

  let exercises = [];
  let recoveryStretches = [];
  if (typeof module !== "undefined" && module.exports) {
    const exerciseData = require("./exercises.js");
    exercises = exerciseData.exercises;
    recoveryStretches = exerciseData.recoveryStretches;
  } else if (global.ExerciseData) {
    exercises = global.ExerciseData.exercises;
    recoveryStretches = global.ExerciseData.recoveryStretches;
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
  const ALLOWED_DIFFICULTIES = {
    Beginner: new Set(["Beginner"]),
    Intermediate: new Set(["Beginner", "Intermediate"]),
    Advanced: new Set(["Beginner", "Intermediate", "Advanced"]),
  };
  const SETS_BY_DIFFICULTY = {
    Beginner: 2,
    Intermediate: 3,
    Advanced: 4,
  };
  const TIMED_EXERCISE_MULTIPLIERS = {
    Beginner: 1,
    Intermediate: 1.5,
    Advanced: 2,
  };
  const AVAILABLE_TIMES = new Set([10, 15, 20, 30, 45, 60]);
  const WARM_UP_MINUTES = {
    Home: { 10: 1, 15: 2, 20: 2, 30: 3, 45: 4, 60: 5 },
    Gym: { 10: 2, 15: 3, 20: 4, 30: 5, 45: 5, 60: 7 },
    Outdoor: { 10: 2, 15: 2, 20: 3, 30: 3, 45: 4, 60: 5 },
  };
  const WARM_UP_ACTIVITIES = {
    Home: [
      {
        name: "Gentle marching",
        targetMuscles: ["quads", "hamstrings", "glutes", "calves"],
      },
      {
        name: "Shoulder rolls",
        targetMuscles: ["shoulders", "upper back"],
      },
    ],
    Gym: [
      {
        name: "Easy treadmill walking or stationary cycling",
        targetMuscles: ["quads", "hamstrings", "glutes", "calves"],
      },
    ],
    Outdoor: [
      {
        name: "Relaxed walking",
        targetMuscles: ["quads", "hamstrings", "glutes", "calves"],
      },
      {
        name: "Gentle arm swings",
        targetMuscles: ["chest", "shoulders", "upper back"],
      },
    ],
  };
  const SECONDS_PER_REP = 3;
  const REST_BETWEEN_SETS_SECONDS = 60;
  const STRETCH_REMINDER = "Stretch gently and stop if you feel pain.";
  const GENERAL_COOLDOWN_STRETCHES = new Set([
    "Standing Chest Opener",
    "Standing Self-Hug Stretch",
    "Supine Figure-Four Stretch",
    "Supine Hamstring Stretch",
    "Straight-Knee Calf Stretch",
  ]);
  const WORKOUT_THEMES = [
    {
      label: "Chest & Triceps",
      muscles: ["chest", "triceps"],
    },
    {
      label: "Back & Biceps",
      muscles: ["upper back", "lower back", "biceps"],
    },
    {
      label: "Lower Body",
      muscles: ["quads", "hamstrings", "glutes", "calves"],
    },
    { label: "Core", muscles: ["core"] },
    {
      label: "Full Body",
      muscles: [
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
      ],
      fullBody: true,
    },
  ];

  function validateSoreMuscles(soreMuscles) {
    if (!Array.isArray(soreMuscles)) {
      throw new TypeError("Sore muscles must be a list.");
    }
    if (!soreMuscles.every((muscle) => MUSCLE_GROUPS.has(muscle))) {
      throw new TypeError("Sore muscles must use the shared muscle-group names.");
    }
  }

  function filterExercisesBySoreMuscles(soreMuscles) {
    validateSoreMuscles(soreMuscles);
    const soreMuscleSet = new Set(soreMuscles);
    const eligibleExercises = exercises.filter(
      (exercise) =>
        !exercise.primaryMuscles.some((muscle) => soreMuscleSet.has(muscle)),
    );
    return [
      ...eligibleExercises.filter(
        (exercise) =>
          !exercise.secondaryMuscles.some((muscle) => soreMuscleSet.has(muscle)),
      ),
      ...eligibleExercises.filter((exercise) =>
        exercise.secondaryMuscles.some((muscle) => soreMuscleSet.has(muscle)),
      ),
    ];
  }

  function createStretchActivity(stretch) {
    return {
      type: "stretch",
      name: stretch.name,
      muscleGroup: stretch.muscleGroup,
      holdSeconds: stretch.holdSeconds,
      sides: stretch.sides,
      totalSeconds: stretch.holdSeconds * stretch.sides,
      equipment: stretch.equipment,
      locations: stretch.locations,
    };
  }

  /**
   * Return the recovery reminder and timed stretches for selected sore muscles.
   */
  function getRecoveryRecommendations(soreMuscles) {
    validateSoreMuscles(soreMuscles);
    const recommendations =
      soreMuscles.length === 0
        ? recoveryStretches.filter((stretch) =>
            GENERAL_COOLDOWN_STRETCHES.has(stretch.name),
          )
        : recoveryStretches.filter((stretch) =>
            soreMuscles.includes(stretch.muscleGroup),
          );
    return {
      reminder: STRETCH_REMINDER,
      stretches: recommendations.map(createStretchActivity),
    };
  }

  function filterExercisesByLocation(location) {
    if (!LOCATIONS.has(location)) {
      throw new TypeError("Location must be Home, Gym, or Outdoor.");
    }
    return exercises.filter((exercise) => exercise.locations.includes(location));
  }

  function filterExercisesByDifficulty(difficulty) {
    if (!DIFFICULTIES.has(difficulty)) {
      throw new TypeError(
        "Difficulty must be Beginner, Intermediate, or Advanced.",
      );
    }
    return exercises.filter((exercise) =>
      ALLOWED_DIFFICULTIES[difficulty].has(exercise.difficulty),
    );
  }

  function adjustExerciseForDifficulty(exercise, difficulty) {
    if (!exercise || typeof exercise !== "object") {
      throw new TypeError("Provide an exercise to estimate.");
    }
    if (!DIFFICULTIES.has(difficulty)) {
      throw new TypeError(
        "Difficulty must be Beginner, Intermediate, or Advanced.",
      );
    }

    if (Number.isFinite(exercise.minutes) && exercise.minutes > 0) {
      return {
        ...exercise,
        minutes: Math.ceil(
          exercise.minutes * TIMED_EXERCISE_MULTIPLIERS[difficulty],
        ),
      };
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

    const sets = SETS_BY_DIFFICULTY[difficulty];
    const reps = Number(match[2]);
    const perSide = /per side$/i.test(exercise.setsReps);
    return {
      ...exercise,
      setsReps: `${sets} sets of ${reps} reps${perSide ? " per side" : ""}`,
    };
  }

  function calculateExerciseDurationSeconds(exercise, difficulty) {
    const adjustedExercise =
      difficulty === undefined
        ? exercise
        : adjustExerciseForDifficulty(exercise, difficulty);
    if (!adjustedExercise || typeof adjustedExercise !== "object") {
      throw new TypeError("Provide an exercise to estimate.");
    }
    if (
      Number.isFinite(adjustedExercise.minutes) &&
      adjustedExercise.minutes > 0
    ) {
      return adjustedExercise.minutes * 60;
    }
    if (typeof adjustedExercise.setsReps !== "string") {
      throw new TypeError("Exercise must have minutes or a sets-and-reps value.");
    }

    const match = adjustedExercise.setsReps.match(
      /^(\d+)\s+sets?\s+of\s+(\d+)\s+reps?(?:\s+per\s+side)?$/i,
    );
    if (!match) {
      throw new TypeError("Exercise sets and reps must use the supported format.");
    }

    const sets = Number(match[1]);
    const reps = Number(match[2]);
    const repsPerSet =
      /per side$/i.test(adjustedExercise.setsReps) ? reps * 2 : reps;
    const totalSeconds =
      sets * repsPerSet * SECONDS_PER_REP +
      (sets - 1) * REST_BETWEEN_SETS_SECONDS;
    return totalSeconds;
  }

  function calculateExerciseDuration(exercise, difficulty) {
    return Math.ceil(
      calculateExerciseDurationSeconds(exercise, difficulty) / 60,
    );
  }

  function calculateWarmUpMinutes(location, minutes) {
    if (!LOCATIONS.has(location)) {
      throw new TypeError("Location must be Home, Gym, or Outdoor.");
    }
    if (!AVAILABLE_TIMES.has(minutes)) {
      throw new TypeError("Available time must be 10, 15, 20, 30, 45, or 60 min.");
    }
    return WARM_UP_MINUTES[location][minutes];
  }

  function getWarmUpActivities(location, soreMuscles) {
    if (!LOCATIONS.has(location)) {
      throw new TypeError("Location must be Home, Gym, or Outdoor.");
    }
    validateSoreMuscles(soreMuscles);
    const soreMuscleSet = new Set(soreMuscles);
    return WARM_UP_ACTIVITIES[location]
      .filter((activity) =>
        activity.targetMuscles.every((muscle) => !soreMuscleSet.has(muscle)),
      )
      .map((activity) => activity.name);
  }

  function filterExercisesByAvailableTime(minutes, difficulty) {
    if (!AVAILABLE_TIMES.has(minutes)) {
      throw new TypeError("Available time must be 10, 15, 20, 30, 45, or 60 min.");
    }
    if (difficulty !== undefined && !DIFFICULTIES.has(difficulty)) {
      throw new TypeError(
        "Difficulty must be Beginner, Intermediate, or Advanced.",
      );
    }
    return exercises.filter(
      (exercise) => calculateExerciseDuration(exercise, difficulty) <= minutes,
    );
  }

  function filterExercises(criteria) {
    if (!criteria || typeof criteria !== "object") {
      throw new TypeError("Provide soreness, location, difficulty, and time criteria.");
    }

    const soreMuscleMatches = filterExercisesBySoreMuscles(criteria.soreMuscles);
    const matchingExercises = [
      filterExercisesByLocation(criteria.location),
      filterExercisesByDifficulty(criteria.difficulty),
      filterExercisesByAvailableTime(criteria.minutes, criteria.difficulty),
    ].map((matches) => new Set(matches));
    const availableActivitySeconds =
      (criteria.minutes -
        calculateWarmUpMinutes(criteria.location, criteria.minutes)) *
      60;

    return soreMuscleMatches.filter((exercise) =>
      matchingExercises.every((matches) => matches.has(exercise)) &&
      calculateExerciseDurationSeconds(exercise, criteria.difficulty) <=
        availableActivitySeconds,
    );
  }

  function findBestWorkout(
    candidates,
    criteria,
    themeMuscles,
    usedExerciseNames = new Set(),
    excludedSignatures = new Set(),
  ) {
    const warmUpMinutes = calculateWarmUpMinutes(
      criteria.location,
      criteria.minutes,
    );
    const availableActivitySeconds = (criteria.minutes - warmUpMinutes) * 60;
    const soreMuscles = new Set(criteria.soreMuscles);
    const exercisesByFamily = new Map();
    candidates.forEach((exercise) => {
      if (!exercisesByFamily.has(exercise.exerciseFamily)) {
        exercisesByFamily.set(exercise.exerciseFamily, []);
      }
      exercisesByFamily.get(exercise.exerciseFamily).push(exercise);
    });

    let combinationsBySeconds = Array.from(
      { length: availableActivitySeconds + 1 },
      () => [null, null],
    );
    combinationsBySeconds[0][themeMuscles === null ? 1 : 0] = {
      exercises: [],
      soreSecondaryCount: 0,
      themeExerciseCount: 0,
      overlapCount: 0,
    };

    exercisesByFamily.forEach((familyExercises) => {
      const nextCombinations = combinationsBySeconds.map((options) =>
        options.slice(),
      );
      combinationsBySeconds.forEach((options, seconds) => {
        options.forEach((combination, hasTheme) => {
          if (!combination) {
            return;
          }
          familyExercises.forEach((exercise) => {
            const durationSeconds = calculateExerciseDurationSeconds(
              exercise,
              criteria.difficulty,
            );
            const totalSeconds = seconds + durationSeconds;
            if (totalSeconds > availableActivitySeconds) {
              return;
            }

            const matchesTheme =
              themeMuscles === null ||
              exercise.primaryMuscles.some((muscle) =>
                themeMuscles.includes(muscle),
              );
            const optionIndex = hasTheme || matchesTheme ? 1 : 0;
            const nextCombination = {
              exercises: [
                ...combination.exercises,
                adjustExerciseForDifficulty(exercise, criteria.difficulty),
              ],
              soreSecondaryCount:
                combination.soreSecondaryCount +
                Number(
                  exercise.secondaryMuscles.some((muscle) =>
                    soreMuscles.has(muscle),
                  ),
                ),
              themeExerciseCount:
                combination.themeExerciseCount + Number(matchesTheme),
              overlapCount:
                combination.overlapCount +
                Number(usedExerciseNames.has(exercise.name)),
            };
            const current = nextCombinations[totalSeconds][optionIndex];
            if (
              !current ||
              nextCombination.soreSecondaryCount <
                current.soreSecondaryCount ||
              (nextCombination.soreSecondaryCount ===
                current.soreSecondaryCount &&
                (nextCombination.themeExerciseCount >
                  current.themeExerciseCount ||
                  (nextCombination.themeExerciseCount ===
                    current.themeExerciseCount &&
                    nextCombination.overlapCount < current.overlapCount)))
            ) {
              nextCombinations[totalSeconds][optionIndex] = nextCombination;
            }
          });
        });
      });
      combinationsBySeconds = nextCombinations;
    });

    for (
      let seconds = availableActivitySeconds;
      seconds > 0;
      seconds -= 1
    ) {
      const combination = combinationsBySeconds[seconds][1];
      if (combination) {
        const signature = combination.exercises
          .map((exercise) => exercise.name)
          .sort()
          .join("|");
        if (excludedSignatures.has(signature)) {
          continue;
        }
        return { ...combination, activitySeconds: seconds };
      }
    }
    return null;
  }

  function buildWorkout(criteria) {
    const workout = findBestWorkout(
      filterExercises(criteria),
      criteria,
      null,
    );
    if (!workout) {
      throw new Error("No exercises fit the selected criteria and time limit.");
    }
    return {
      exercises: workout.exercises,
      warmUpActivities: getWarmUpActivities(
        criteria.location,
        criteria.soreMuscles,
      ),
      warmUpMinutes: calculateWarmUpMinutes(
        criteria.location,
        criteria.minutes,
      ),
      totalMinutes:
        Math.ceil(workout.activitySeconds / 60) +
        calculateWarmUpMinutes(criteria.location, criteria.minutes),
    };
  }

  function generateWorkoutOptions(criteria) {
    const candidates = filterExercises(criteria);
    if (candidates.length === 0) {
      return [];
    }

    const suggestedStretches = getRecoveryRecommendations(
      criteria.soreMuscles,
    ).stretches;
    const warmUpMinutes = calculateWarmUpMinutes(
      criteria.location,
      criteria.minutes,
    );
    const availableActivitySeconds = (criteria.minutes - warmUpMinutes) * 60;
    const usedExerciseNames = new Set();
    const workoutSignatures = new Set();
    const options = [];
    const themePools = [];

    WORKOUT_THEMES.forEach((theme) => {
      const themeExercises = candidates.filter((exercise) =>
        theme.fullBody
          ? exercise.primaryMuscles.length >= 3
          : exercise.primaryMuscles.some((muscle) =>
              theme.muscles.includes(muscle),
            ),
      );
      if (themeExercises.length === 0) {
        return;
      }

      if (theme.fullBody) {
        themePools.push({ theme, themeCandidates: themeExercises });
        return;
      }

      themePools.push({ theme, themeCandidates: candidates });
    });

    function addOption(themePool) {
      const { theme, themeCandidates } = themePool;
      const workout = findBestWorkout(
        themeCandidates,
        criteria,
        theme.muscles,
        usedExerciseNames,
        workoutSignatures,
      );
      if (!workout) {
        return;
      }

      const signature = workout.exercises
        .map((exercise) => exercise.name)
        .sort()
        .join("|");
      if (workoutSignatures.has(signature)) {
        return false;
      }
      workoutSignatures.add(signature);
      workout.exercises.forEach((exercise) =>
        usedExerciseNames.add(exercise.name),
      );

      let totalActivitySeconds = workout.activitySeconds;
      const stretchActivities = [];
      suggestedStretches.forEach((stretch) => {
        const nextActivitySeconds = totalActivitySeconds + stretch.totalSeconds;
        if (nextActivitySeconds <= availableActivitySeconds) {
          stretchActivities.push(stretch);
          totalActivitySeconds = nextActivitySeconds;
        }
      });

      const equipment = [
        ...new Set(
          workout.exercises
            .map((exercise) => exercise.equipment)
            .filter((item) => item !== "None"),
        ),
      ];

      options.push({
        label: theme.label,
        warmUpActivities: getWarmUpActivities(
          criteria.location,
          criteria.soreMuscles,
        ),
        warmUpMinutes,
        totalMinutes:
          Math.ceil(totalActivitySeconds / 60) + warmUpMinutes,
        equipment: equipment.length > 0 ? equipment.join(", ") : "No equipment",
        exercises: [...workout.exercises, ...stretchActivities],
        ...(stretchActivities.length > 0
          ? { stretchReminder: STRETCH_REMINDER }
          : {}),
      });
    }

    themePools.forEach((themePool) => {
      if (options.length === 3) {
        return;
      }
      addOption(themePool);
    });

    return options;
  }

  const WorkoutGenerator = Object.freeze({
    filterExercisesBySoreMuscles,
    filterExercisesByLocation,
    filterExercisesByDifficulty,
    adjustExerciseForDifficulty,
    calculateExerciseDuration,
    calculateWarmUpMinutes,
    filterExercisesByAvailableTime,
    filterExercises,
    getRecoveryRecommendations,
    buildWorkout,
    generateWorkoutOptions,
  });

  if (typeof module !== "undefined" && module.exports) {
    module.exports = WorkoutGenerator;
  }
  global.WorkoutGenerator = WorkoutGenerator;
})(typeof globalThis !== "undefined" ? globalThis : this);
