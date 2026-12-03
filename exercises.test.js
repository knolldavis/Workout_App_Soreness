const assert = require("node:assert/strict");
const test = require("node:test");
const { exercises } = require("./exercises.js");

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

test("exercise data contains sixty-five complete exercises", () => {
  assert.equal(exercises.length, 65);
  assert.ok(exercises.filter((exercise) => exercise.location === "Home").length >= 10);
  assert.ok(exercises.filter((exercise) => exercise.location === "Gym").length >= 15);
  assert.ok(exercises.filter((exercise) => exercise.location === "Outdoor").length >= 10);
  assert.ok(exercises.filter((exercise) => exercise.difficulty === "Intermediate").length >= 10);
  assert.equal(exercises.filter((exercise) => exercise.location === "Home" && exercise.difficulty === "Advanced").length, 5);
  assert.equal(exercises.filter((exercise) => exercise.location === "Gym" && exercise.difficulty === "Advanced").length, 5);
  assert.equal(exercises.filter((exercise) => exercise.location === "Outdoor" && exercise.difficulty === "Advanced").length, 5);

  exercises.forEach((exercise) => {
    assert.equal(typeof exercise.name, "string");
    assert.ok(exercise.name.trim());
    assert.ok(Array.isArray(exercise.muscles));
    assert.ok(exercise.muscles.length > 0);
    assert.ok(exercise.muscles.every((muscle) => MUSCLE_GROUPS.has(muscle)));
    assert.equal(typeof exercise.equipment, "string");
    assert.equal(typeof exercise.location, "string");
    assert.equal(typeof exercise.difficulty, "string");

    if (exercise.setsReps == null) {
      assert.ok(Number.isFinite(exercise.minutes));
      assert.ok(exercise.minutes > 0);
    } else {
      assert.equal(typeof exercise.setsReps, "string");
      assert.ok(exercise.setsReps.trim());
    }
  });
});
