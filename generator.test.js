const assert = require("node:assert/strict");
const test = require("node:test");
const { exercises } = require("./exercises.js");
const ALLOWED_DIFFICULTIES = {
  Beginner: ["Beginner"],
  Intermediate: ["Beginner", "Intermediate"],
  Advanced: ["Beginner", "Intermediate", "Advanced"],
};
const {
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
} = require("./generator.js");

function getWorkoutExercises(option) {
  return option.exercises.filter((activity) => activity.type !== "stretch");
}

function getStretchActivities(option) {
  return option.exercises.filter((activity) => activity.type === "stretch");
}

function calculateExerciseSeconds(exercise) {
  if (Number.isFinite(exercise.minutes) && exercise.minutes > 0) {
    return exercise.minutes * 60;
  }

  const match = exercise.setsReps.match(
    /^(\d+)\s+sets?\s+of\s+(\d+)\s+reps?(?:\s+per side)?$/i,
  );
  assert.ok(match, `Unsupported exercise prescription: ${exercise.setsReps}`);
  const sets = Number(match[1]);
  const reps = Number(match[2]);
  const repsPerSet = /per side$/i.test(exercise.setsReps) ? reps * 2 : reps;
  return sets * repsPerSet * 3 + (sets - 1) * 60;
}

function calculateOptionTotalMinutes(option) {
  const activitySeconds = option.exercises.reduce(
    (total, activity) =>
      total +
      (activity.type === "stretch"
        ? activity.totalSeconds
        : calculateExerciseSeconds(activity)),
    0,
  );
  return option.warmUpMinutes + Math.ceil(activitySeconds / 60);
}

test("an empty sore-muscle list returns every exercise", () => {
  const filtered = filterExercisesBySoreMuscles([]);
  assert.equal(filtered.length, exercises.length);
});

test("sore primary muscles exclude exercises while sore secondary muscles are allowed", () => {
  const filtered = filterExercisesBySoreMuscles(["chest"]);

  assert.ok(filtered.length < exercises.length);
  assert.ok(filtered.every((exercise) => !exercise.primaryMuscles.includes("chest")));
  assert.ok(
    filtered.some((exercise) => exercise.secondaryMuscles.includes("chest")),
  );
});

test("multiple sore muscles remove exercises that match any of them", () => {
  const filtered = filterExercisesBySoreMuscles(["quads", "calves"]);

  filtered.forEach((exercise) => {
    assert.ok(!exercise.primaryMuscles.includes("quads"));
    assert.ok(!exercise.primaryMuscles.includes("calves"));
  });
});

test("exercises without sore secondary muscles are prioritized", () => {
  const filtered = filterExercisesBySoreMuscles(["hamstrings"]);
  const preferred = filtered.filter(
    (exercise) => !exercise.secondaryMuscles.includes("hamstrings"),
  );
  const fallback = filtered.filter((exercise) =>
    exercise.secondaryMuscles.includes("hamstrings"),
  );

  assert.ok(preferred.length > 0);
  assert.ok(fallback.length > 0);
  assert.ok(
    filtered.indexOf(preferred[preferred.length - 1]) <
      filtered.indexOf(fallback[0]),
  );
});

test("invalid sore-muscle names are rejected", () => {
  assert.throws(
    () => filterExercisesBySoreMuscles(["forearms"]),
    /shared muscle-group names/,
  );
});

test("location filter returns only Home exercises", () => {
  const filtered = filterExercisesByLocation("Home");
  assert.ok(filtered.length > 0);
  filtered.forEach((exercise) => {
    assert.ok(exercise.locations.includes("Home"));
  });
});

test("location filter returns only Gym exercises", () => {
  const filtered = filterExercisesByLocation("Gym");
  assert.ok(filtered.length > 0);
  filtered.forEach((exercise) => {
    assert.ok(exercise.locations.includes("Gym"));
  });
});

test("location filter returns only Outdoor exercises", () => {
  const filtered = filterExercisesByLocation("Outdoor");
  assert.ok(filtered.length > 0);
  filtered.forEach((exercise) => {
    assert.ok(exercise.locations.includes("Outdoor"));
  });
});

test("invalid locations are rejected", () => {
  assert.throws(
    () => filterExercisesByLocation("Office"),
    /Location must be Home, Gym, or Outdoor/,
  );
});

test("difficulty filters include the selected level and all permitted lower levels", () => {
  const expectedDifficulties = {
    Beginner: ["Beginner"],
    Intermediate: ["Beginner", "Intermediate"],
    Advanced: ["Beginner", "Intermediate", "Advanced"],
  };

  Object.entries(expectedDifficulties).forEach(([difficulty, allowed]) => {
    const filtered = filterExercisesByDifficulty(difficulty);
    assert.ok(filtered.length > 0);
    assert.ok(filtered.every((exercise) => allowed.includes(exercise.difficulty)));
    allowed.forEach((level) => {
      assert.ok(filtered.some((exercise) => exercise.difficulty === level));
    });
  });
});

test("Beginner difficulty excludes Intermediate and Advanced exercises", () => {
  const filtered = filterExercisesByDifficulty("Beginner");
  filtered.forEach((exercise) => {
    assert.equal(exercise.difficulty, "Beginner");
  });
});

test("invalid difficulties are rejected", () => {
  assert.throws(
    () => filterExercisesByDifficulty("Expert"),
    /Difficulty must be Beginner, Intermediate, or Advanced/,
  );
});

test("exercise duration estimates sets, reps, and rest, rounding up to minutes", () => {
  const pushUp = exercises.find((exercise) => exercise.name === "Push-Up");
  assert.equal(calculateExerciseDuration(pushUp), 4);
});

test("exercise duration counts reps on each side", () => {
  const splitSquat = exercises.find(
    (exercise) => exercise.name === "Split Squat",
  );
  assert.equal(calculateExerciseDuration(splitSquat), 5);
});

test("rep-based prescriptions use difficulty sets and preserve reps without mutation", () => {
  const pushUp = exercises.find((exercise) => exercise.name === "Push-Up");
  const originalSetsReps = pushUp.setsReps;
  const setsByDifficulty = {
    Beginner: "2 sets of 10 reps",
    Intermediate: "3 sets of 10 reps",
    Advanced: "4 sets of 10 reps",
  };

  Object.entries(setsByDifficulty).forEach(([difficulty, setsReps]) => {
    const adjusted = adjustExerciseForDifficulty(pushUp, difficulty);
    assert.notEqual(adjusted, pushUp);
    assert.equal(adjusted.setsReps, setsReps);
    assert.equal(pushUp.setsReps, originalSetsReps);
  });
});

test("timed prescriptions use difficulty multipliers rounded up to whole minutes", () => {
  const timedExercise = { minutes: 3, setsReps: null };

  assert.equal(
    adjustExerciseForDifficulty(timedExercise, "Beginner").minutes,
    3,
  );
  assert.equal(
    adjustExerciseForDifficulty(timedExercise, "Intermediate").minutes,
    5,
  );
  assert.equal(
    adjustExerciseForDifficulty(timedExercise, "Advanced").minutes,
    6,
  );
  assert.equal(timedExercise.minutes, 3);
});

test("exercise durations use adjusted sets and count both sides", () => {
  const exercise = { setsReps: "3 sets of 10 reps" };
  const perSideExercise = { setsReps: "3 sets of 10 reps per side" };

  assert.equal(calculateExerciseDuration(exercise, "Beginner"), 2);
  assert.equal(calculateExerciseDuration(exercise, "Intermediate"), 4);
  assert.equal(calculateExerciseDuration(exercise, "Advanced"), 5);
  assert.equal(calculateExerciseDuration(perSideExercise, "Intermediate"), 5);
});

test("timed exercises use their listed minutes", () => {
  const walking = exercises.find((exercise) => exercise.name === "Brisk Walking");
  assert.equal(calculateExerciseDuration(walking), 10);
});

test("warm-up durations match the location and workout-time table", () => {
  const expected = {
    Home: [1, 2, 2, 3, 4, 5],
    Gym: [2, 3, 4, 5, 5, 7],
    Outdoor: [2, 2, 3, 3, 4, 5],
  };
  const times = [10, 15, 20, 30, 45, 60];

  Object.entries(expected).forEach(([location, minutesByTime]) => {
    times.forEach((minutes, index) => {
      assert.equal(
        calculateWarmUpMinutes(location, minutes),
        minutesByTime[index],
      );
    });
  });
});

test("warm-up activity suggestions match location and avoid sore target muscles", () => {
  const home = buildWorkout({
    soreMuscles: ["quads"],
    location: "Home",
    difficulty: "Beginner",
    minutes: 30,
  });
  const gym = buildWorkout({
    soreMuscles: ["calves"],
    location: "Gym",
    difficulty: "Beginner",
    minutes: 30,
  });
  const outdoor = buildWorkout({
    soreMuscles: ["shoulders"],
    location: "Outdoor",
    difficulty: "Beginner",
    minutes: 30,
  });
  const noSoreness = buildWorkout({
    soreMuscles: [],
    location: "Home",
    difficulty: "Beginner",
    minutes: 30,
  });

  assert.deepEqual(home.warmUpActivities, ["Shoulder rolls"]);
  assert.deepEqual(gym.warmUpActivities, []);
  assert.deepEqual(outdoor.warmUpActivities, ["Relaxed walking"]);
  assert.deepEqual(noSoreness.warmUpActivities, [
    "Gentle marching",
    "Shoulder rolls",
  ]);
});

test("available-time filter only returns exercises that fit", () => {
  const filtered = filterExercisesByAvailableTime(10);
  assert.ok(filtered.length > 0);
  filtered.forEach((exercise) => {
    assert.ok(calculateExerciseDuration(exercise) <= 10);
  });
});

test("unsupported available times and prescriptions are rejected", () => {
  assert.throws(
    () => filterExercisesByAvailableTime(11),
    /Available time must be 10, 15, 20, 30, 45, or 60 min/,
  );
  assert.throws(
    () => calculateExerciseDuration({ setsReps: "some reps" }),
    /supported format/,
  );
  assert.throws(
    () => calculateWarmUpMinutes("Basement", 10),
    /Location must be Home, Gym, or Outdoor/,
  );
  assert.throws(
    () => calculateWarmUpMinutes("Home", 11),
    /Available time must be 10, 15, 20, 30, 45, or 60 min/,
  );
});

test("combined filter returns exercises matching all four criteria", () => {
  const criteria = {
    soreMuscles: ["chest"],
    location: "Home",
    difficulty: "Beginner",
    minutes: 10,
  };
  const filtered = filterExercises(criteria);
  const activityMinutes =
    criteria.minutes -
    calculateWarmUpMinutes(criteria.location, criteria.minutes);

  assert.ok(filtered.length > 0);
  assert.ok(filtered.every((exercise) => !exercise.primaryMuscles.includes("chest")));
  assert.ok(
    filtered.every((exercise) => exercise.locations.includes(criteria.location)),
  );
  assert.ok(
    filtered.every((exercise) =>
      ["Beginner"].includes(exercise.difficulty),
    ),
  );
  assert.ok(
    filtered.every(
      (exercise) =>
        calculateExerciseDuration(exercise, criteria.difficulty) <=
        activityMinutes,
    ),
  );
});

test("combined filtering keeps sore-secondary exercises after suitable alternatives", () => {
  const filtered = filterExercises({
    soreMuscles: ["hamstrings"],
    location: "Home",
    difficulty: "Beginner",
    minutes: 30,
  });
  const preferred = filtered.filter(
    (exercise) => !exercise.secondaryMuscles.includes("hamstrings"),
  );
  const fallback = filtered.filter((exercise) =>
    exercise.secondaryMuscles.includes("hamstrings"),
  );

  assert.ok(preferred.length > 0);
  assert.ok(fallback.length > 0);
  assert.ok(
    filtered.indexOf(preferred[preferred.length - 1]) <
      filtered.indexOf(fallback[0]),
  );
});

test("G2: generated workouts prefer a same-family exercise without sore-secondary overlap", () => {
  const criteria = {
    soreMuscles: ["chest"],
    location: "Home",
    difficulty: "Advanced",
    minutes: 45,
  };
  const eligible = filterExercises(criteria);
  const pikePushUp = eligible.find(
    (exercise) => exercise.name === "Pike Push-Up",
  );
  const diveBomberPushUp = eligible.find(
    (exercise) => exercise.name === "Dive Bomber Push-Up",
  );
  const options = generateWorkoutOptions(criteria);

  assert.ok(pikePushUp);
  assert.ok(diveBomberPushUp);
  assert.equal(pikePushUp.exerciseFamily, diveBomberPushUp.exerciseFamily);
  assert.equal(calculateExerciseDuration(pikePushUp, "Advanced"), 5);
  assert.equal(calculateExerciseDuration(diveBomberPushUp, "Advanced"), 5);
  assert.ok(
    getWorkoutExercises(options[0]).some(
      (exercise) => exercise.name === "Pike Push-Up",
    ),
  );
  assert.ok(
    options.every((option) =>
      getWorkoutExercises(option).every(
        (exercise) => exercise.name !== "Dive Bomber Push-Up",
      ),
    ),
  );
});

test("combined filter rejects missing or invalid criteria", () => {
  assert.throws(() => filterExercises(), /Provide soreness, location, difficulty, and time criteria/);
  assert.throws(
    () =>
      filterExercises({
        soreMuscles: [],
        location: "Home",
        difficulty: "Beginner",
        minutes: 11,
      }),
    /Available time must be 10, 15, 20, 30, 45, or 60 min/,
  );
});

test("workout builder adds unique eligible exercises without exceeding time", () => {
  const criteria = {
    soreMuscles: ["chest"],
    location: "Home",
    difficulty: "Beginner",
    minutes: 10,
  };
  const workout = buildWorkout(criteria);
  const selectedNames = workout.exercises.map((exercise) => exercise.name);
  const eligible = filterExercises(criteria);
  const activityMinutes =
    criteria.minutes -
    calculateWarmUpMinutes(criteria.location, criteria.minutes);

  assert.ok(workout.exercises.length > 0);
  assert.equal(new Set(selectedNames).size, selectedNames.length);
  assert.equal(
    new Set(workout.exercises.map((exercise) => exercise.exerciseFamily)).size,
    workout.exercises.length,
  );
  assert.equal(workout.warmUpMinutes, calculateWarmUpMinutes(criteria.location, criteria.minutes));
  assert.ok(workout.totalMinutes <= criteria.minutes);
  assert.equal(
    workout.totalMinutes,
    workout.warmUpMinutes +
      Math.ceil(
        workout.exercises.reduce(
          (total, exercise) => total + calculateExerciseSeconds(exercise),
          0,
        ) / 60,
      ),
  );
  workout.exercises.forEach((exercise) => {
    assert.ok(!exercise.primaryMuscles.includes("chest"));
  });
  eligible
    .filter((exercise) => !selectedNames.includes(exercise.name))
    .forEach((exercise) => {
      assert.ok(
        workout.totalMinutes -
          workout.warmUpMinutes +
          calculateExerciseDuration(exercise, criteria.difficulty) >
          activityMinutes,
      );
    });
});

test("workout builder chooses the greatest available duration without exceeding time", () => {
  const criteria = {
    soreMuscles: ["quads"],
    location: "Outdoor",
    difficulty: "Beginner",
    minutes: 60,
  };
  const eligible = filterExercises(criteria);
  const workout = buildWorkout(criteria);
  const possibleTotals = new Set([0]);
  const warmUpMinutes = calculateWarmUpMinutes(
    criteria.location,
    criteria.minutes,
  );
  const activitySeconds = (criteria.minutes - warmUpMinutes) * 60;
  const families = new Map();
  eligible.forEach((exercise) => {
    if (!families.has(exercise.exerciseFamily)) {
      families.set(exercise.exerciseFamily, []);
    }
    families.get(exercise.exerciseFamily).push(exercise);
  });

  families.forEach((familyExercises) => {
    const nextTotals = new Set(possibleTotals);
    possibleTotals.forEach((total) => {
      familyExercises.forEach((exercise) => {
        const nextTotal =
          total + calculateExerciseSeconds(
            adjustExerciseForDifficulty(exercise, criteria.difficulty),
          );
        if (nextTotal <= activitySeconds) {
          nextTotals.add(nextTotal);
        }
      });
    });
    possibleTotals.clear();
    nextTotals.forEach((total) => possibleTotals.add(total));
  });

  assert.equal(
    workout.totalMinutes,
    warmUpMinutes + Math.ceil(Math.max(...possibleTotals) / 60),
  );
});

test("workout builder reports when no exercises match", () => {
  assert.throws(
    () =>
      buildWorkout({
        soreMuscles: [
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
        location: "Home",
        difficulty: "Beginner",
        minutes: 10,
      }),
    /No exercises fit the selected criteria and time limit/,
  );
});

test("option generator returns three different options within selected constraints", () => {
  const criteria = {
    soreMuscles: ["chest"],
    location: "Home",
    difficulty: "Beginner",
    minutes: 10,
  };
  const options = generateWorkoutOptions(criteria);

  assert.ok(options.length > 0 && options.length <= 3);
  assert.equal(new Set(options.map((option) => option.label)).size, options.length);
  const allowedThemes = new Set([
    "Chest & Triceps",
    "Back & Biceps",
    "Lower Body",
    "Core",
    "Full Body",
  ]);
  options.forEach((option) => {
    assert.ok(allowedThemes.has(option.label));
    assert.equal(typeof option.equipment, "string");
    assert.ok(option.equipment.length > 0);
    assert.ok(Array.isArray(option.exercises) && option.exercises.length > 0);
    assert.deepEqual(option.warmUpActivities, [
      "Gentle marching",
      "Shoulder rolls",
    ]);
  });
  assert.ok(options.every((option) => option.totalMinutes <= criteria.minutes));
  assert.ok(
    options.every(
      (option) =>
        option.warmUpMinutes ===
        calculateWarmUpMinutes(criteria.location, criteria.minutes),
    ),
  );
  assert.ok(
    options.every((option) =>
      Array.isArray(option.warmUpActivities),
    ),
  );
  options.forEach((option) => {
    assert.equal(option.totalMinutes, calculateOptionTotalMinutes(option));
    const workoutExercises = getWorkoutExercises(option);
    const stretches = getStretchActivities(option);
    assert.ok(workoutExercises.length > 0);
    const exerciseNames = workoutExercises.map((exercise) => exercise.name);
    assert.equal(new Set(exerciseNames).size, exerciseNames.length);
    assert.equal(
      new Set(workoutExercises.map((exercise) => exercise.exerciseFamily)).size,
      workoutExercises.length,
    );
    workoutExercises.forEach((exercise) => {
      assert.ok(!exercise.primaryMuscles.includes("chest"));
    });
    stretches.forEach((stretch) => {
      assert.equal(stretch.type, "stretch");
      assert.equal(stretch.totalSeconds, stretch.holdSeconds * stretch.sides);
      assert.ok(stretch.locations.includes(criteria.location));
      assert.equal(stretch.equipment, "None");
    });
    if (stretches.length > 0) {
      assert.equal(
        option.stretchReminder,
        "Stretch gently and stop if you feel pain.",
      );
    }
  });

  const workoutSignatures = options.map((option) =>
    getWorkoutExercises(option)
      .map((exercise) => exercise.name)
      .sort()
      .join("|"),
  );
  assert.equal(new Set(workoutSignatures).size, options.length);
});

test("options use exercises eligible at the selected location and difficulty", () => {
  const criteria = {
    soreMuscles: ["quads"],
    location: "Outdoor",
    difficulty: "Beginner",
    minutes: 60,
  };
  const options = generateWorkoutOptions(criteria);

  options.forEach((option) => {
    assert.ok(option.totalMinutes <= criteria.minutes);
    const workoutExercises = getWorkoutExercises(option);
    const stretches = getStretchActivities(option);
    assert.ok(
      workoutExercises.every(
        (exercise) => !exercise.primaryMuscles.includes("quads"),
      ),
    );
    assert.ok(
      workoutExercises.every((exercise) =>
        exercise.locations.includes(criteria.location),
      ),
    );
    assert.ok(
      workoutExercises.every((exercise) =>
        ["Beginner"].includes(exercise.difficulty),
      ),
    );
    assert.ok(
      stretches.every((stretch) => stretch.locations.includes(criteria.location)),
    );
  });
});

test("recovery recommendations match the selected sore muscles", () => {
  const recommendations = getRecoveryRecommendations(["quads", "calves"]);

  assert.equal(
    recommendations.reminder,
    "Stretch gently and stop if you feel pain.",
  );
  assert.equal(recommendations.stretches.length, 4);
  assert.ok(
    recommendations.stretches.every((stretch) =>
      ["quads", "calves"].includes(stretch.muscleGroup),
    ),
  );
  recommendations.stretches.forEach((stretch) => {
    assert.equal(stretch.type, "stretch");
    assert.equal(stretch.totalSeconds, stretch.holdSeconds * stretch.sides);
    assert.equal(stretch.equipment, "None");
  });
  assert.equal(
    recommendations.stretches.find(
      (stretch) => stretch.name === "Standing Quad Stretch",
    ).totalSeconds,
    40,
  );
});

test("no sore muscles returns a general cooldown and invalid muscles are rejected", () => {
  const recommendations = getRecoveryRecommendations([]);

  assert.equal(recommendations.stretches.length, 5);
  assert.deepEqual(
    recommendations.stretches.map((stretch) => stretch.muscleGroup),
    ["chest", "upper back", "glutes", "hamstrings", "calves"],
  );
  assert.throws(
    () => getRecoveryRecommendations(["forearms"]),
    /shared muscle-group names/,
  );
});

test("G8: each workout uses at most one exercise from each family", () => {
  const options = generateWorkoutOptions({
    soreMuscles: [],
    location: "Home",
    difficulty: "Beginner",
    minutes: 30,
  });

  assert.ok(options.length > 0);
  options.forEach((option) => {
    const workoutExercises = getWorkoutExercises(option);
    const families = workoutExercises.map((exercise) => exercise.exerciseFamily);
    assert.equal(new Set(families).size, families.length);
  });
});

test("G9: sore lower-body muscles still produce distinct themed options", () => {
  const criteria = {
    soreMuscles: ["quads", "calves"],
    location: "Home",
    difficulty: "Beginner",
    minutes: 30,
  };
  const options = generateWorkoutOptions(criteria);

  assert.equal(options.length, 3);
  assert.equal(new Set(options.map((option) => option.label)).size, 3);
  assert.equal(
    new Set(
      options.map((option) =>
        getWorkoutExercises(option)
          .map((exercise) => exercise.name)
          .sort()
          .join("|"),
      ),
    ).size,
    options.length,
  );
  options.forEach((option) => {
    assert.ok(option.totalMinutes <= criteria.minutes);
    const themeMuscles = {
      "Chest & Triceps": ["chest", "triceps"],
      "Back & Biceps": ["upper back", "lower back", "biceps"],
      "Lower Body": ["quads", "hamstrings", "glutes", "calves"],
      Core: ["core"],
    }[option.label];
    assert.ok(
      getWorkoutExercises(option).some((exercise) =>
        exercise.primaryMuscles.some((muscle) => themeMuscles.includes(muscle)),
      ),
    );
    getWorkoutExercises(option).forEach((exercise) => {
      assert.ok(!exercise.primaryMuscles.includes("quads"));
      assert.ok(!exercise.primaryMuscles.includes("calves"));
    });
  });
});

test("combined activity seconds are rounded once and options use available time well", () => {
  const criteria = {
    soreMuscles: ["quads", "calves"],
    location: "Home",
    difficulty: "Beginner",
    minutes: 30,
  };
  const options = generateWorkoutOptions(criteria);

  assert.ok(options.length > 0);
  options.forEach((option) => {
    const exercises = getWorkoutExercises(option);
    const stretches = getStretchActivities(option);
    const exactExerciseSeconds = exercises.reduce(
      (total, exercise) => total + calculateExerciseSeconds(exercise),
      0,
    );
    const exactStretchSeconds = stretches.reduce(
      (total, stretch) => total + stretch.totalSeconds,
      0,
    );
    const separatelyRoundedMinutes =
      option.warmUpMinutes +
      exercises.reduce(
        (total, exercise) =>
          total + calculateExerciseDuration(exercise),
        0,
      ) +
      Math.ceil(exactStretchSeconds / 60);

    assert.equal(
      option.totalMinutes,
      option.warmUpMinutes +
        Math.ceil((exactExerciseSeconds + exactStretchSeconds) / 60),
    );
    assert.notEqual(option.totalMinutes, separatelyRoundedMinutes);
    assert.ok(option.totalMinutes >= 22);
    assert.ok(option.totalMinutes <= criteria.minutes);
  });
});

test("Chest & Triceps options include a primary chest or triceps exercise", () => {
  const options = generateWorkoutOptions({
    soreMuscles: ["chest"],
    location: "Home",
    difficulty: "Advanced",
    minutes: 45,
  });
  const chestOption = options.find(
    (option) => option.label === "Chest & Triceps",
  );

  assert.ok(chestOption);
  assert.ok(
    getWorkoutExercises(chestOption).some((exercise) =>
      exercise.primaryMuscles.some((muscle) =>
        ["chest", "triceps"].includes(muscle),
      ),
    ),
  );
});

test("G12: generateWorkoutOptions rejects invalid and missing criteria", () => {
  const criteria = {
    soreMuscles: [],
    location: "Home",
    difficulty: "Beginner",
    minutes: 10,
  };
  const invalidCases = [
    [undefined, /Provide soreness, location, difficulty, and time criteria/],
    [null, /Provide soreness, location, difficulty, and time criteria/],
    [{ ...criteria, location: "Beach" }, /Location must be Home, Gym, or Outdoor/],
    [{ ...criteria, minutes: 25 }, /Available time must be 10, 15, 20, 30, 45, or 60 min/],
    [{ ...criteria, difficulty: "Expert" }, /Difficulty must be Beginner, Intermediate, or Advanced/],
    [{ ...criteria, soreMuscles: ["neck"] }, /shared muscle-group names/],
    [{ location: "Home", difficulty: "Beginner", minutes: 10 }, /Sore muscles must be a list/],
  ];

  invalidCases.forEach(([invalidCriteria, expectedError]) => {
    assert.throws(
      () => generateWorkoutOptions(invalidCriteria),
      expectedError,
    );
  });
});

test("G10: sparse eligible families return only the available themed options", () => {
  const criteria = {
    soreMuscles: ["chest", "shoulders", "biceps", "triceps", "upper back", "lower back", "core", "glutes", "hamstrings"],
    location: "Home",
    difficulty: "Beginner",
    minutes: 10,
  };
  const options = generateWorkoutOptions(criteria);
  const soreMuscles = new Set(criteria.soreMuscles);
  const availableActivityMinutes =
    criteria.minutes -
    calculateWarmUpMinutes(criteria.location, criteria.minutes);

  assert.ok(options.length >= 1 && options.length <= 2);
  options.forEach((option) => {
    const workoutExercises = getWorkoutExercises(option);
    assert.ok(workoutExercises.length > 0);
    assert.ok(option.totalMinutes <= criteria.minutes);
    assert.ok(
      workoutExercises.every((exercise) =>
        exercise.locations.includes(criteria.location),
      ),
    );
    assert.ok(
      workoutExercises.every((exercise) => exercise.difficulty === "Beginner"),
    );
    assert.ok(
      workoutExercises.every(
        (exercise) =>
          !exercise.primaryMuscles.some((muscle) => soreMuscles.has(muscle)),
      ),
    );
    assert.ok(
      workoutExercises.every(
        (exercise) =>
          calculateExerciseDuration(exercise) <= availableActivityMinutes,
      ),
    );
    assert.equal(option.totalMinutes, calculateOptionTotalMinutes(option));
  });
});

test("G11: no eligible workout exercises returns an empty list", () => {
  const options = generateWorkoutOptions({
    soreMuscles: [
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
    location: "Home",
    difficulty: "Beginner",
    minutes: 10,
  });

  assert.deepEqual(options, []);
  assert.equal(
    getRecoveryRecommendations([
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
    ]).stretches.length,
    22,
  );
});

test("eligible workouts add recommended stretches when time permits", () => {
  const criteria = {
    soreMuscles: ["quads", "calves"],
    location: "Home",
    difficulty: "Beginner",
    minutes: 30,
  };
  const options = generateWorkoutOptions(criteria);

  assert.ok(options.some((option) => getStretchActivities(option).length > 0));
  options.forEach((option) => {
    assert.ok(getWorkoutExercises(option).length > 0);
    assert.equal(option.totalMinutes, calculateOptionTotalMinutes(option));
    assert.ok(option.totalMinutes <= criteria.minutes);
    if (getStretchActivities(option).length > 0) {
      assert.equal(
        option.stretchReminder,
        "Stretch gently and stop if you feel pain.",
      );
    }
  });
});

test("themed options can use eligible full-body exercises as supplements", () => {
  const options = generateWorkoutOptions({
    soreMuscles: [],
    location: "Outdoor",
    difficulty: "Advanced",
    minutes: 60,
  });

  assert.ok(
    options.some((option) =>
      getWorkoutExercises(option).some(
        (exercise) => exercise.primaryMuscles.length >= 3,
      ),
    ),
  );
});

test("a full-body theme is available when fewer themed options can be built", () => {
  const options = generateWorkoutOptions({
    soreMuscles: ["lower back", "core"],
    location: "Home",
    difficulty: "Beginner",
    minutes: 10,
  });
  const fullBodyOption = options.find((option) => option.label === "Full Body");

  assert.ok(fullBodyOption);
  assert.ok(
    getWorkoutExercises(fullBodyOption).every(
      (exercise) => exercise.primaryMuscles.length >= 3,
    ),
  );
});

test("generated prescriptions are adjusted without mutating exercise records", () => {
  const setsByDifficulty = {
    Beginner: 2,
    Intermediate: 3,
    Advanced: 4,
  };
  const multipliers = { Beginner: 1, Intermediate: 1.5, Advanced: 2 };
  const originalPrescriptions = exercises.map((exercise) => [
    exercise.name,
    exercise.minutes,
    exercise.setsReps,
  ]);

  Object.entries(setsByDifficulty).forEach(([difficulty, sets]) => {
    const options = generateWorkoutOptions({
      soreMuscles: [],
      location: "Outdoor",
      difficulty,
      minutes: 60,
    });

    options.flatMap(getWorkoutExercises).forEach((adjusted) => {
      const original = exercises.find(
        (exercise) => exercise.name === adjusted.name,
      );
      if (original.setsReps) {
        const match = original.setsReps.match(
          /^\d+\s+sets?\s+of\s+(\d+\s+reps?(?:\s+per\s+side)?)$/i,
        );
        assert.ok(match);
        assert.equal(adjusted.setsReps, `${sets} sets of ${match[1]}`);
      } else {
        assert.equal(
          adjusted.minutes,
          Math.ceil(original.minutes * multipliers[difficulty]),
        );
      }
    });
  });

  assert.deepEqual(
    exercises.map((exercise) => [
      exercise.name,
      exercise.minutes,
      exercise.setsReps,
    ]),
    originalPrescriptions,
  );
});

test("G7: all 54 location, difficulty, and time combinations include warm-up", (t) => {
  const locations = ["Home", "Gym", "Outdoor"];
  const difficulties = ["Beginner", "Intermediate", "Advanced"];
  const times = [10, 15, 20, 30, 45, 60];
  const warmUpActivitiesByLocation = {
    Home: ["Gentle marching", "Shoulder rolls"],
    Gym: ["Easy treadmill walking or stationary cycling"],
    Outdoor: ["Relaxed walking", "Gentle arm swings"],
  };
  let verified = 0;

  locations.forEach((location) => {
    difficulties.forEach((difficulty) => {
      times.forEach((minutes) => {
        const criteria = { soreMuscles: [], location, difficulty, minutes };
        const options = generateWorkoutOptions(criteria);
        verified += 1;
        const warmUpMinutes = calculateWarmUpMinutes(location, minutes);
        assert.ok(options.length > 0 && options.length <= 3);
        assert.equal(
          new Set(options.map((option) => option.label)).size,
          options.length,
        );
        options.forEach((option) => {
          assert.equal(option.warmUpMinutes, warmUpMinutes);
          assert.ok(option.totalMinutes <= minutes);
          assert.ok(getWorkoutExercises(option).length > 0);
          assert.equal(option.totalMinutes, calculateOptionTotalMinutes(option));
          assert.deepEqual(
            option.warmUpActivities,
            warmUpActivitiesByLocation[location],
          );
          assert.ok(
            getWorkoutExercises(option).every((exercise) =>
              exercise.locations.includes(location),
            ),
          );
          assert.ok(
            getWorkoutExercises(option).every((exercise) =>
              ALLOWED_DIFFICULTIES[difficulty].includes(exercise.difficulty),
            ),
          );
          assert.ok(
            getStretchActivities(option).every((stretch) =>
              stretch.locations.includes(location),
            ),
          );
          assert.equal(
            new Set(
              getWorkoutExercises(option).map(
                (exercise) => exercise.exerciseFamily,
              ),
            ).size,
            getWorkoutExercises(option).length,
          );
        });
      });
    });
  });

  assert.equal(verified, 54);
  t.diagnostic(`Verified all 54 combinations.`);
});
