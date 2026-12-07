// inputs.test.js — Davis Knoll (knolldavis)
// Automated checks for the input logic. Case IDs match spec.md → Validation plan.
// Run with: node --test inputs.test.js
const assert = require("node:assert/strict");
const test = require("node:test");
const { createInputState, MUSCLE_GROUPS } = require("./inputs.js");

function toDetails(state) {
  state.pickGender("Male");
  state.goNext(); // -> sore
  state.goNext(); // -> details
}

test("I1: Next does nothing until a gender is picked; only one gender at a time", () => {
  const s = createInputState();
  s.goNext();
  assert.equal(s.getSnapshot().screen, "start");
  s.pickGender("Male");
  s.pickGender("Female");
  assert.equal(s.getSnapshot().gender, "Female");
  s.goNext();
  assert.equal(s.getSnapshot().screen, "sore");
});

test("I2: gender changes only the gender field of the hand-off", () => {
  const a = createInputState();
  const b = createInputState();
  for (const [st, g] of [[a, "Male"], [b, "Female"]]) {
    st.pickGender(g);
    st.toggleMuscle("chest");
    st.setMinutes(45);
  }
  const ca = a.buildCriteria();
  const cb = b.buildCriteria();
  assert.equal(ca.gender, "Male");
  assert.equal(cb.gender, "Female");
  assert.deepEqual({ ...ca, gender: null }, { ...cb, gender: null });
});

test("I3: tapping only quads sends exactly ['quads']", () => {
  const s = createInputState();
  s.pickGender("Male");
  s.toggleMuscle("quads");
  assert.deepEqual(s.buildCriteria().soreMuscles, ["quads"]);
});

test("I4: tapping quads twice un-selects it", () => {
  const s = createInputState();
  s.toggleMuscle("quads");
  s.toggleMuscle("quads");
  assert.deepEqual(s.buildCriteria().soreMuscles, []);
});

test("I5: switching front/back never changes the selection", () => {
  const s = createInputState();
  s.toggleMuscle("calves");
  s.setView("back");
  s.setView("front");
  s.setView("back");
  assert.deepEqual(s.getSnapshot().soreMuscles, ["calves"]);
});

test("I6: all 11 sore -> Rest Day, never Workout details", () => {
  const s = createInputState();
  s.pickGender("Female");
  s.goNext();
  MUSCLE_GROUPS.forEach((m) => s.toggleMuscle(m));
  s.goNext();
  assert.equal(s.getSnapshot().screen, "rest");
});

test("I7: 10 of 11 sore -> Workout details (boundary)", () => {
  for (const left of MUSCLE_GROUPS) {
    const s = createInputState();
    s.pickGender("Male");
    s.goNext();
    MUSCLE_GROUPS.filter((m) => m !== left).forEach((m) => s.toggleMuscle(m));
    s.goNext();
    assert.equal(s.getSnapshot().screen, "details", `left out ${left}`);
  }
});

test("I8: no muscles selected is allowed and sends an empty list", () => {
  const s = createInputState();
  toDetails(s);
  assert.equal(s.getSnapshot().screen, "details");
  assert.deepEqual(s.buildCriteria().soreMuscles, []);
});

test("I9: defaults are 30 min, Home, Beginner", () => {
  const s = createInputState();
  toDetails(s);
  const c = s.buildCriteria();
  assert.equal(c.minutes, 30);
  assert.equal(c.location, "Home");
  assert.equal(c.difficulty, "Beginner");
});

test("I10: last choice in each row wins", () => {
  const s = createInputState();
  toDetails(s);
  s.setMinutes(45);
  s.setLocation("Gym");
  s.setDifficulty("Advanced");
  s.setMinutes(10);
  assert.deepEqual(
    (({ minutes, location, difficulty }) => ({ minutes, location, difficulty }))(s.buildCriteria()),
    { minutes: 10, location: "Gym", difficulty: "Advanced" },
  );
});

test("I11: Back keeps every choice", () => {
  const s = createInputState();
  s.pickGender("Female");
  s.goNext();
  s.toggleMuscle("chest");
  s.toggleMuscle("triceps");
  s.goNext();
  s.setMinutes(45);
  s.setLocation("Outdoor");
  const before = s.buildCriteria();
  s.goBack(); // -> sore
  s.goBack(); // -> start
  s.goNext();
  s.goNext();
  assert.equal(s.getSnapshot().screen, "details");
  assert.deepEqual(s.buildCriteria(), before);
  s.showWorkout();
  s.goBack(); // Back from Pick a workout -> details
  assert.equal(s.getSnapshot().screen, "details");
  assert.deepEqual(s.buildCriteria(), before);
});

test("I12: Start over / New workout clears everything", () => {
  const s = createInputState();
  s.pickGender("Female");
  s.toggleMuscle("core");
  s.setMinutes(60);
  s.setLocation("Gym");
  s.setDifficulty("Advanced");
  s.startOver();
  assert.deepEqual(s.getSnapshot(), {
    screen: "start",
    gender: null,
    view: "front",
    soreMuscles: [],
    minutes: 30,
    location: "Home",
    difficulty: "Beginner",
  });
});

test("I15: every name sent is one of the 11 shared names, spelled exactly", () => {
  for (const m of MUSCLE_GROUPS) {
    const s = createInputState();
    s.toggleMuscle(m);
    assert.deepEqual(s.buildCriteria().soreMuscles, [m]);
  }
  const s = createInputState();
  assert.throws(() => s.toggleMuscle("neck"));
  assert.throws(() => s.toggleMuscle("Upper Back"));
  assert.throws(() => s.setMinutes(25));
  assert.throws(() => s.setLocation("Beach"));
  assert.throws(() => s.setDifficulty("Expert"));
  assert.throws(() => s.pickGender("Other"));
});

test("I16: many fast taps — odd count selected, even count un-selected", () => {
  const s = createInputState();
  for (let i = 0; i < 7; i++) s.toggleMuscle("glutes");
  assert.deepEqual(s.getSnapshot().soreMuscles, ["glutes"]);
  for (let i = 0; i < 7; i++) s.toggleMuscle("glutes");
  assert.deepEqual(s.getSnapshot().soreMuscles, []);
  const t = createInputState();
  t.pickGender("Male");
  for (let i = 0; i < 5; i++) t.goNext(); // extra Next presses never skip past Workout details or start a workout
  assert.equal(t.getSnapshot().screen, "details");
});
