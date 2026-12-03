const assert = require("node:assert/strict");
const test = require("node:test");
const { exercises } = require("./exercises.js");
const {
  filterExercisesBySoreMuscles,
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
