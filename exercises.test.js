const assert = require("node:assert/strict");
const test = require("node:test");
const { exercises, recoveryStretches } = require("./exercises.js");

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
const OUTDOOR_EQUIPMENT = new Set(["None", "Park bench", "Park steps"]);
const OUTDOOR_ONLY_CARDIO = new Set(["Outdoor Sprint", "Hill Climb", "Hill Sprint"]);

test("exercise data contains sixty-five complete exercises", () => {
  assert.equal(exercises.length, 65);
  assert.equal(new Set(exercises.map((exercise) => exercise.name)).size, 65);
  assert.ok(exercises.filter((exercise) => exercise.difficulty === "Intermediate").length >= 10);

  exercises.forEach((exercise) => {
    assert.equal(typeof exercise.name, "string");
    assert.ok(exercise.name.trim());
    assert.equal(typeof exercise.exerciseFamily, "string");
    assert.ok(exercise.exerciseFamily.trim());
    assert.ok(Array.isArray(exercise.primaryMuscles));
    assert.ok(exercise.primaryMuscles.length > 0);
    assert.ok(exercise.primaryMuscles.every((muscle) => MUSCLE_GROUPS.has(muscle)));
    assert.ok(Array.isArray(exercise.secondaryMuscles));
    assert.ok(exercise.secondaryMuscles.every((muscle) => MUSCLE_GROUPS.has(muscle)));
    assert.ok(
      exercise.primaryMuscles.every(
        (muscle) => !exercise.secondaryMuscles.includes(muscle),
      ),
    );
    assert.ok(Array.isArray(exercise.locations));
    assert.ok(exercise.locations.length > 0);
    assert.equal(new Set(exercise.locations).size, exercise.locations.length);
    assert.ok(exercise.locations.every((location) => LOCATIONS.has(location)));
    assert.equal(typeof exercise.equipment, "string");
    assert.ok(["Beginner", "Intermediate", "Advanced"].includes(exercise.difficulty));
    assert.ok(
      (typeof exercise.setsReps === "string" && exercise.setsReps.trim()) ||
        (Number.isFinite(exercise.minutes) && exercise.minutes > 0),
    );
    assert.ok(exercise.image === null || typeof exercise.image === "string");
    assert.ok(!Object.hasOwn(exercise, "muscles"));
    assert.ok(!Object.hasOwn(exercise, "location"));
  });
});

test("recovery stretches are separate, complete, and available without equipment", () => {
  assert.equal(recoveryStretches.length, 22);
  assert.equal(
    new Set(recoveryStretches.map((stretch) => stretch.name)).size,
    recoveryStretches.length,
  );
  assert.deepEqual(
    [...new Set(recoveryStretches.map((stretch) => stretch.muscleGroup))],
    [...MUSCLE_GROUPS],
  );

  recoveryStretches.forEach((stretch) => {
    assert.equal(typeof stretch.name, "string");
    assert.ok(stretch.name.trim());
    assert.ok(MUSCLE_GROUPS.has(stretch.muscleGroup));
    assert.ok(Number.isInteger(stretch.holdSeconds) && stretch.holdSeconds > 0);
    assert.ok(stretch.sides === 1 || stretch.sides === 2);
    assert.equal(stretch.equipment, "None");
    assert.deepEqual(stretch.locations, ["Home", "Gym", "Outdoor"]);
    assert.ok(!Object.hasOwn(stretch, "exerciseFamily"));
    assert.ok(!exercises.some((exercise) => exercise.name === stretch.name));
  });

  const standingQuadStretch = recoveryStretches.find(
    (stretch) => stretch.name === "Standing Quad Stretch",
  );
  assert.deepEqual(
    {
      muscleGroup: standingQuadStretch.muscleGroup,
      holdSeconds: standingQuadStretch.holdSeconds,
      sides: standingQuadStretch.sides,
    },
    { muscleGroup: "quads", holdSeconds: 20, sides: 2 },
  );
});

test("locations follow equipment rules and bodyweight exercises are gym-eligible", () => {
  exercises.forEach((exercise) => {
    if (exercise.locations.includes("Home")) {
      assert.equal(exercise.equipment, "None", `${exercise.name} must not require equipment at Home`);
    }

    if (exercise.locations.includes("Outdoor")) {
      assert.ok(
        OUTDOOR_EQUIPMENT.has(exercise.equipment),
        `${exercise.name} uses equipment not allowed Outdoors`,
      );
    }

    if (exercise.equipment === "None" && !OUTDOOR_ONLY_CARDIO.has(exercise.name)) {
      assert.ok(
        exercise.locations.includes("Gym"),
        `${exercise.name} should be available as a bodyweight exercise at the Gym`,
      );
    }
  });

  const pushUp = exercises.find((exercise) => exercise.name === "Push-Up");
  assert.deepEqual(pushUp.locations, ["Home", "Gym", "Outdoor"]);
});

test("similar exercise variations share an exercise family", () => {
  const familyByName = new Map(
    exercises.map((exercise) => [exercise.name, exercise.exerciseFamily]),
  );
  const pushUpFamily = familyByName.get("Push-Up");
  const squatFamily = familyByName.get("Bodyweight Squat");

  ["Knee Push-Up", "Kneeling Triceps Push-Up", "Park Bench Push-Up"].forEach(
    (name) => assert.equal(familyByName.get(name), pushUpFamily),
  );
  ["Barbell Squat", "Heavy Barbell Squat", "Squat Hold"].forEach(
    (name) => assert.equal(familyByName.get(name), squatFamily),
  );
  assert.notEqual(pushUpFamily, squatFamily);
});

test("compound exercises list their main target muscles as primary", () => {
  const primaryByName = new Map(
    exercises.map((exercise) => [exercise.name, exercise.primaryMuscles]),
  );

  assert.deepEqual(primaryByName.get("Push-Up"), ["chest", "triceps"]);
  assert.deepEqual(primaryByName.get("Bodyweight Squat"), ["quads", "glutes"]);
  assert.deepEqual(primaryByName.get("Bench Triceps Dip"), ["triceps", "chest"]);
  assert.deepEqual(primaryByName.get("Romanian Deadlift"), ["hamstrings", "glutes"]);
  assert.deepEqual(primaryByName.get("Outdoor Burpee"), [
    "chest",
    "shoulders",
    "quads",
    "glutes",
  ]);
  assert.deepEqual(primaryByName.get("Muscle-Up"), [
    "upper back",
    "chest",
    "triceps",
  ]);
});

test("equipment-based exercises are limited to the appropriate location", () => {
  exercises.forEach((exercise) => {
    if (exercise.equipment === "Park bench" || exercise.equipment === "Park steps") {
      assert.deepEqual(exercise.locations, ["Outdoor"]);
    } else if (exercise.equipment !== "None") {
      assert.deepEqual(exercise.locations, ["Gym"]);
    }
  });
});

test("gym exercises list required supports and loading equipment", () => {
  const equipmentByName = new Map(
    exercises.map((exercise) => [exercise.name, exercise.equipment]),
  );

  assert.equal(equipmentByName.get("Dumbbell Bench Press"), "Dumbbells and bench");
  assert.equal(equipmentByName.get("Dumbbell Pullover"), "Dumbbell and bench");
  assert.equal(
    equipmentByName.get("Barbell Squat"),
    "Barbell, weight plates, and squat rack",
  );
  assert.equal(equipmentByName.get("Romanian Deadlift"), "Barbell and weight plates");
  assert.equal(
    equipmentByName.get("Heavy Barbell Squat"),
    "Barbell, weight plates, and squat rack",
  );
  assert.equal(
    equipmentByName.get("Weighted Pull-Up"),
    "Pull-up bar, weight belt, and weight plate",
  );
  assert.equal(equipmentByName.get("Barbell Deadlift"), "Barbell and weight plates");
});
