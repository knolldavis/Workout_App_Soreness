const assert = require("node:assert/strict");
const test = require("node:test");
const { createFlowState, sampleOptions } = require("./workout.js");

test("sample options are three labeled choices with three exercises each", () => {
  assert.deepEqual(
    sampleOptions.map((option) => option.label),
    ["Sample option A", "Sample option B", "Sample option C"],
  );
  assert.ok(sampleOptions.every((option) => option.exercises.length === 3));
  assert.equal(createFlowState(sampleOptions).getSnapshot().screen, "options");
});

function makeOptions() {
  const exercise = {
    name: "Sample exercise",
    muscles: ["chest"],
    equipment: "None",
    location: "Home",
    difficulty: "Beginner",
    minutes: 3,
    setsReps: null,
    image: null,
  };
  const exercises = [exercise, exercise, exercise];
  return ["A", "B", "C"].map((label) => ({
    label,
    totalMinutes: 30,
    equipment: "None",
    exercises,
  }));
}

test("selecting an option starts at its first exercise", () => {
  const state = createFlowState(makeOptions());
  state.selectOption(1);

  assert.deepEqual(state.getSnapshot(), {
    screen: "exercise",
    selectedOptionIndex: 1,
    exerciseIndex: 0,
  });
});

test("Back from the first exercise returns to option selection", () => {
  const state = createFlowState(makeOptions());
  state.selectOption(0);
  state.previousExercise();

  assert.deepEqual(state.getSnapshot(), {
    screen: "options",
    selectedOptionIndex: null,
    exerciseIndex: 0,
  });
});

test("Next advances one exercise at a time, then opens Recovery and Done", () => {
  const state = createFlowState(makeOptions());
  state.selectOption(0);
  state.nextExercise();
  assert.equal(state.getSnapshot().exerciseIndex, 1);

  state.nextExercise();
  assert.equal(state.getSnapshot().exerciseIndex, 2);

  state.nextExercise();
  assert.equal(state.getSnapshot().screen, "recovery");
  state.finishRecovery();
  assert.equal(state.getSnapshot().screen, "done");
});

test("starting over resets the workout flow", () => {
  const state = createFlowState(makeOptions());
  state.selectOption(2);
  state.nextExercise();
  state.startOver();

  assert.deepEqual(state.getSnapshot(), {
    screen: "options",
    selectedOptionIndex: null,
    exerciseIndex: 0,
  });
});

test("invalid option counts are rejected", () => {
  assert.throws(() => createFlowState([]), /exactly three options/);
});
