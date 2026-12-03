const assert = require("node:assert/strict");
const test = require("node:test");
const { generateWorkoutOptions } = require("./generator.js");
const { createFlowState } = require("./workout.js");

const criteria = {
  soreMuscles: ["chest"],
  location: "Home",
  difficulty: "Beginner",
  minutes: 10,
};

function getGeneratedOptions() {
  return generateWorkoutOptions(criteria);
}

test("generator options match the workout flow's input shape", () => {
  const options = getGeneratedOptions();

  assert.equal(options.length, 3);
  options.forEach((option) => {
    assert.equal(typeof option.label, "string");
    assert.equal(typeof option.totalMinutes, "number");
    assert.ok(option.totalMinutes <= criteria.minutes);
    assert.equal(typeof option.equipment, "string");
    assert.ok(Array.isArray(option.exercises));
    option.exercises.forEach((exercise) => {
      assert.equal(typeof exercise.name, "string");
      assert.ok(Array.isArray(exercise.muscles));
      assert.equal(typeof exercise.equipment, "string");
      assert.equal(typeof exercise.location, "string");
      assert.equal(typeof exercise.difficulty, "string");
      assert.ok(exercise.image === null || typeof exercise.image === "string");
      assert.ok(
        typeof exercise.setsReps === "string" ||
          (typeof exercise.minutes === "number" && exercise.minutes > 0),
      );
    });
  });

  assert.equal(createFlowState(options).getSnapshot().screen, "options");
});

test("selecting each generated option starts with its first exercise", () => {
  const options = getGeneratedOptions();

  options.forEach((option, index) => {
    const state = createFlowState(options);
    state.selectOption(index);
    assert.deepEqual(state.getSnapshot(), {
      screen: "exercise",
      selectedOptionIndex: index,
      exerciseIndex: 0,
    });
    assert.ok(option.exercises.length > 0);
  });
});

test("Back from the first exercise returns to option selection", () => {
  const state = createFlowState(getGeneratedOptions());
  state.selectOption(0);
  state.previousExercise();

  assert.deepEqual(state.getSnapshot(), {
    screen: "options",
    selectedOptionIndex: null,
    exerciseIndex: 0,
  });
});

test("Next and Back move one generated exercise at a time", () => {
  const options = getGeneratedOptions();
  const optionIndex = options.findIndex((option) => option.exercises.length > 1);
  assert.notEqual(optionIndex, -1);

  const state = createFlowState(options);
  state.selectOption(optionIndex);
  state.nextExercise();
  assert.equal(state.getSnapshot().exerciseIndex, 1);
  state.previousExercise();
  assert.equal(state.getSnapshot().exerciseIndex, 0);
});

test("Next from the last generated exercise opens Recovery, then Done", () => {
  const options = getGeneratedOptions();
  const optionIndex = options.findIndex((option) => option.exercises.length > 1);
  assert.notEqual(optionIndex, -1);

  const state = createFlowState(options);
  state.selectOption(optionIndex);
  const exerciseCount = options[optionIndex].exercises.length;
  for (let index = 1; index < exerciseCount; index += 1) {
    state.nextExercise();
  }
  assert.equal(state.getSnapshot().exerciseIndex, exerciseCount - 1);

  state.previousExercise();
  assert.equal(state.getSnapshot().exerciseIndex, exerciseCount - 2);
  state.nextExercise();
  assert.equal(state.getSnapshot().exerciseIndex, exerciseCount - 1);
  state.nextExercise();
  assert.equal(state.getSnapshot().screen, "recovery");

  state.finishRecovery();
  assert.equal(state.getSnapshot().screen, "done");
});

test("a one-exercise option handles both navigation boundaries", () => {
  const options = getGeneratedOptions().map((option) => ({
    ...option,
    exercises: [option.exercises[0]],
  }));
  const state = createFlowState(options);
  state.selectOption(0);
  state.nextExercise();
  assert.equal(state.getSnapshot().screen, "recovery");

  state.startOver();
  state.selectOption(0);
  state.previousExercise();
  assert.equal(state.getSnapshot().screen, "options");
});

test("starting over clears the selected option and exercise position", () => {
  const state = createFlowState(getGeneratedOptions());
  state.selectOption(2);
  state.startOver();

  assert.deepEqual(state.getSnapshot(), {
    screen: "options",
    selectedOptionIndex: null,
    exerciseIndex: 0,
  });
});

test("generator failure for fewer than three valid workouts is not hidden", () => {
  assert.throws(
    () =>
      generateWorkoutOptions({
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
    /Cannot create three distinct workout options/,
  );
});
