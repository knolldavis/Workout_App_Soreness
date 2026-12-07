const assert = require("node:assert/strict");
const test = require("node:test");
const WorkoutGenerator = require("./generator.js");
const WorkoutFlow = require("./workout.js");

const exercise = (overrides = {}) => ({
  exerciseFamily: "push",
  name: "Sample press",
  primaryMuscles: ["chest"],
  secondaryMuscles: ["triceps"],
  equipment: "None",
  locations: ["Home", "Gym"],
  difficulty: "Beginner",
  minutes: null,
  setsReps: "2 sets of 8 reps",
  image: null,
  ...overrides,
});

const stretch = (overrides = {}) => ({
  type: "stretch",
  name: "Standing Chest Opener",
  muscleGroup: "chest",
  holdSeconds: 20,
  sides: 1,
  totalSeconds: 20,
  equipment: "None",
  locations: ["Home", "Gym", "Outdoor"],
  ...overrides,
});

const option = (activities = [exercise()], overrides = {}) => ({
  label: "Chest & Triceps",
  warmUpMinutes: 2,
  warmUpActivities: ["Gentle marching"],
  totalMinutes: 10,
  equipment: "No equipment",
  exercises: activities,
  ...(activities.some((activity) => activity.type === "stretch")
    ? { stretchReminder: "Stretch gently and stop if you feel pain." }
    : {}),
  ...overrides,
});

const options = (count = 3) =>
  Array.from({ length: count }, (_, index) =>
    option([exercise({ exerciseFamily: `family-${index}`, name: `Move ${index}` })], {
      label: `Theme ${index}`,
    }),
  );

test("validates the generated option and activity contract", () => {
  const generated = [
    option([
      exercise(),
      stretch(),
    ]),
  ];

  assert.equal(WorkoutFlow.createFlowState(generated).getSnapshot().screen, "options");
});

test("accepts zero to three options and starts Recovery when none fit", () => {
  for (let count = 1; count <= 3; count += 1) {
    assert.equal(WorkoutFlow.createFlowState(options(count)).getSnapshot().screen, "options");
  }

  const state = WorkoutFlow.createFlowState([]);
  assert.equal(state.getSnapshot().screen, "recovery");
  state.finishRecovery();
  assert.equal(state.getSnapshot().screen, "done");
});

test("selecting each option starts at its first activity", () => {
  const generated = options();
  generated.forEach((_, index) => {
    const state = WorkoutFlow.createFlowState(generated);
    state.selectOption(index);
    assert.deepEqual(state.getSnapshot(), {
      screen: "exercise",
      selectedOptionIndex: index,
      exerciseIndex: 0,
    });
  });
});

test("Back and Next move one activity at a time and cross screen boundaries safely", () => {
  const state = WorkoutFlow.createFlowState([
    option([exercise(), stretch()]),
  ]);
  state.selectOption(0);
  state.nextExercise();
  assert.equal(state.getSnapshot().exerciseIndex, 1);
  state.previousExercise();
  assert.equal(state.getSnapshot().exerciseIndex, 0);
  state.previousExercise();
  assert.deepEqual(state.getSnapshot(), {
    screen: "options",
    selectedOptionIndex: null,
    exerciseIndex: 0,
  });
  state.selectOption(0);
  state.nextExercise();
  state.nextExercise();
  assert.equal(state.getSnapshot().screen, "recovery");
  state.finishRecovery();
  assert.equal(state.getSnapshot().screen, "done");
});

test("one-activity options handle both ends of navigation", () => {
  const state = WorkoutFlow.createFlowState([option()]);
  state.selectOption(0);
  state.nextExercise();
  assert.equal(state.getSnapshot().screen, "recovery");

  const secondState = WorkoutFlow.createFlowState([option()]);
  secondState.selectOption(0);
  secondState.previousExercise();
  assert.equal(secondState.getSnapshot().screen, "options");
});

test("rejects malformed options, activities, and repeated exercise families", () => {
  assert.throws(() => WorkoutFlow.createFlowState(options(4)), /up to three options/);
  assert.throws(
    () => WorkoutFlow.createFlowState([option([exercise()], { warmUpActivities: undefined })]),
    /incomplete/,
  );
  assert.throws(
    () => WorkoutFlow.createFlowState([option([exercise()], { warmUpActivities: [""] })]),
    /incomplete/,
  );
  assert.throws(
    () => WorkoutFlow.createFlowState([option([], { warmUpMinutes: undefined })]),
    /incomplete/,
  );
  assert.throws(
    () => WorkoutFlow.createFlowState([option([stretch()])]),
    /incomplete/,
  );
  assert.throws(
    () => WorkoutFlow.createFlowState([option([exercise(), exercise()])]),
    /repeats an exercise family/,
  );
  assert.throws(
    () => WorkoutFlow.createFlowState([option([exercise({ primaryMuscles: undefined })])]),
    /incomplete/,
  );
  assert.throws(
    () => WorkoutFlow.createFlowState([option([exercise({ secondaryMuscles: undefined })])]),
    /incomplete/,
  );
  assert.throws(
    () => WorkoutFlow.createFlowState([option([exercise({ minutes: undefined })])]),
    /incomplete/,
  );
  assert.throws(
    () =>
      WorkoutFlow.createFlowState([
        option([exercise({ secondaryMuscles: ["chest"] })]),
      ]),
    /incomplete/,
  );
  assert.throws(
    () => WorkoutFlow.createFlowState([option([exercise({ locations: ["Beach"] })])]),
    /incomplete/,
  );
  assert.throws(
    () =>
      WorkoutFlow.createFlowState([
        option([exercise(), stretch({ sides: 3 })]),
      ]),
    /Recovery stretch data is incomplete/,
  );
  assert.throws(
    () =>
      WorkoutFlow.createFlowState([
        option([exercise(), stretch({ type: "exercise" })]),
      ]),
    /incomplete/,
  );
});

test("Recovery recommendations use the generator helper and prescribed hold data", () => {
  const recommendations = WorkoutGenerator.getRecoveryRecommendations(["quads", "calves"]);

  assert.equal(recommendations.reminder, "Stretch gently and stop if you feel pain.");
  assert.equal(recommendations.stretches.length, 4);
  recommendations.stretches.forEach((item) => {
    assert.equal(item.type, "stretch");
    assert.ok(["quads", "calves"].includes(item.muscleGroup));
    assert.equal(item.totalSeconds, item.holdSeconds * item.sides);
    assert.equal(item.equipment, "None");
  });

  const generalCooldown = WorkoutGenerator.getRecoveryRecommendations([]);
  assert.equal(generalCooldown.stretches.length, 5);
  assert.deepEqual(
    generalCooldown.stretches.map((item) => item.name),
    [
      "Standing Chest Opener",
      "Standing Self-Hug Stretch",
      "Supine Figure-Four Stretch",
      "Supine Hamstring Stretch",
      "Straight-Knee Calf Stretch",
    ],
  );
});

test("actual generator results pass flow validation with up to three options", () => {
  const generated = WorkoutGenerator.generateWorkoutOptions({
    soreMuscles: ["chest"],
    location: "Home",
    difficulty: "Beginner",
    minutes: 10,
  });

  assert.ok(generated.length <= 3);
  assert.ok(generated.every((item) =>
    Array.isArray(item.warmUpActivities) &&
    item.warmUpActivities.every((activity) => typeof activity === "string"),
  ));
  if (generated.length > 0) {
    assert.equal(WorkoutFlow.createFlowState(generated).getSnapshot().screen, "options");
  } else {
    assert.equal(WorkoutFlow.createFlowState(generated).getSnapshot().screen, "recovery");
  }
});

test("reset clears the active option and activity index", () => {
  const state = WorkoutFlow.createFlowState(options());
  state.selectOption(2);
  state.nextExercise();
  state.startOver();
  assert.deepEqual(state.getSnapshot(), {
    screen: "options",
    selectedOptionIndex: null,
    exerciseIndex: 0,
  });
});
