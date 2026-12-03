const assert = require("node:assert/strict");
const test = require("node:test");
const { exercises } = require("./exercises.js");
const { createFlowState } = require("./workout.js");
const {
  filterExercisesBySoreMuscles,
  filterExercisesByLocation,
  filterExercisesByDifficulty,
  calculateExerciseDuration,
  filterExercisesByAvailableTime,
  filterExercises,
  buildWorkout,
  generateWorkoutOptions,
} = require("./generator.js");

test("an empty sore-muscle list returns every exercise", () => {
  const filtered = filterExercisesBySoreMuscles([]);
  assert.equal(filtered.length, exercises.length);
});

test("sore muscles remove exercises that work those muscles", () => {
  const filtered = filterExercisesBySoreMuscles(["chest"]);

  assert.ok(filtered.length < exercises.length);
  filtered.forEach((exercise) => {
    assert.ok(!exercise.muscles.includes("chest"));
  });
});

test("multiple sore muscles remove exercises that match any of them", () => {
  const filtered = filterExercisesBySoreMuscles(["quads", "calves"]);

  filtered.forEach((exercise) => {
    assert.ok(!exercise.muscles.includes("quads"));
    assert.ok(!exercise.muscles.includes("calves"));
  });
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
    assert.equal(exercise.location, "Home");
  });
});

test("location filter returns only Gym exercises", () => {
  const filtered = filterExercisesByLocation("Gym");
  assert.ok(filtered.length > 0);
  filtered.forEach((exercise) => {
    assert.equal(exercise.location, "Gym");
  });
});

test("location filter returns only Outdoor exercises", () => {
  const filtered = filterExercisesByLocation("Outdoor");
  assert.ok(filtered.length > 0);
  filtered.forEach((exercise) => {
    assert.equal(exercise.location, "Outdoor");
  });
});

test("invalid locations are rejected", () => {
  assert.throws(
    () => filterExercisesByLocation("Office"),
    /Location must be Home, Gym, or Outdoor/,
  );
});

test("difficulty filter returns only Beginner exercises", () => {
  const filtered = filterExercisesByDifficulty("Beginner");
  assert.ok(filtered.length > 0);
  filtered.forEach((exercise) => {
    assert.equal(exercise.difficulty, "Beginner");
  });
});

test("difficulty filter returns only Intermediate exercises", () => {
  const filtered = filterExercisesByDifficulty("Intermediate");
  assert.ok(filtered.length > 0);
  filtered.forEach((exercise) => {
    assert.equal(exercise.difficulty, "Intermediate");
  });
});

test("difficulty filter returns only Advanced exercises", () => {
  const filtered = filterExercisesByDifficulty("Advanced");
  assert.ok(filtered.length > 0);
  filtered.forEach((exercise) => {
    assert.equal(exercise.difficulty, "Advanced");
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
    (exercise) => exercise.name === "Bulgarian Split Squat",
  );
  assert.equal(calculateExerciseDuration(splitSquat), 5);
});

test("timed exercises use their listed minutes", () => {
  const walking = exercises.find((exercise) => exercise.name === "Brisk Walking");
  assert.equal(calculateExerciseDuration(walking), 10);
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
});

test("combined filter returns exercises matching all four criteria", () => {
  const criteria = {
    soreMuscles: ["chest"],
    location: "Home",
    difficulty: "Beginner",
    minutes: 10,
  };
  const filtered = filterExercises(criteria);

  assert.ok(filtered.length > 0);
  filtered.forEach((exercise) => {
    assert.ok(!exercise.muscles.includes("chest"));
    assert.equal(exercise.location, criteria.location);
    assert.equal(exercise.difficulty, criteria.difficulty);
    assert.ok(calculateExerciseDuration(exercise) <= criteria.minutes);
  });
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

  assert.ok(workout.exercises.length > 0);
  assert.equal(new Set(selectedNames).size, selectedNames.length);
  assert.ok(workout.totalMinutes <= criteria.minutes);
  assert.equal(
    workout.totalMinutes,
    workout.exercises.reduce(
      (total, exercise) => total + calculateExerciseDuration(exercise),
      0,
    ),
  );
  workout.exercises.forEach((exercise) => {
    assert.ok(!exercise.muscles.includes("chest"));
  });
  eligible
    .filter((exercise) => !selectedNames.includes(exercise.name))
    .forEach((exercise) => {
      assert.ok(
        workout.totalMinutes + calculateExerciseDuration(exercise) > criteria.minutes,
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
  const possibleTotals = new Set();

  for (let selection = 1; selection < 1 << eligible.length; selection += 1) {
    let total = 0;
    eligible.forEach((exercise, index) => {
      if (selection & (1 << index)) {
        total += calculateExerciseDuration(exercise);
      }
    });
    if (total <= criteria.minutes) {
      possibleTotals.add(total);
    }
  }

  assert.equal(workout.totalMinutes, Math.max(...possibleTotals));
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

test("option generator returns three different Riley-compatible options", () => {
  const criteria = {
    soreMuscles: ["chest"],
    location: "Home",
    difficulty: "Beginner",
    minutes: 10,
  };
  const options = generateWorkoutOptions(criteria);

  assert.equal(options.length, 3);
  assert.deepEqual(
    options.map((option) => option.label),
    ["Workout A", "Workout B", "Workout C"],
  );
  assert.ok(options.every((option) => option.totalMinutes <= criteria.minutes));

  const workoutSignatures = options.map((option) =>
    option.exercises
      .map((exercise) => exercise.name)
      .sort()
      .join("|"),
  );
  assert.equal(new Set(workoutSignatures).size, 3);

  options.forEach((option) => {
    const exerciseNames = option.exercises.map((exercise) => exercise.name);
    assert.equal(new Set(exerciseNames).size, exerciseNames.length);
    option.exercises.forEach((exercise) => {
      assert.ok(!exercise.muscles.includes("chest"));
    });
  });

  assert.equal(createFlowState(options).getSnapshot().screen, "options");
});

test("options use the closest distinct mixes when the exercise pool is small", () => {
  const criteria = {
    soreMuscles: ["quads"],
    location: "Outdoor",
    difficulty: "Beginner",
    minutes: 60,
  };
  const options = generateWorkoutOptions(criteria);

  assert.deepEqual(
    options.map((option) => option.totalMinutes),
    [9, 8, 5],
  );
  options.forEach((option) => {
    assert.ok(option.totalMinutes <= criteria.minutes);
    assert.ok(option.exercises.every((exercise) => !exercise.muscles.includes("quads")));
  });
});

test("option generator reports when it cannot make three distinct workouts", () => {
  assert.throws(
    () =>
      generateWorkoutOptions({
        soreMuscles: ["chest", "hamstrings"],
        location: "Outdoor",
        difficulty: "Advanced",
        minutes: 10,
      }),
    /Cannot create three distinct workout options/,
  );
});
