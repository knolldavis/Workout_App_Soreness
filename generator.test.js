const assert = require("node:assert/strict");
const test = require("node:test");
const { exercises } = require("./exercises.js");
const {
  filterExercisesBySoreMuscles,
  filterExercisesByLocation,
  filterExercisesByDifficulty,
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
