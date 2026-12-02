# Team Rules for AI Agents

Every agent working in this repository (Codex, Claude, or any other) must read and follow this file before doing anything.

## Project

- App: a web app that builds a workout around the muscles that are sore or fatigued.
- Platform: a single `index.html` web app hosted on GitHub Pages.
- The design lives in `spec.md`. It is the source of truth.

## Team rules

1. Read `spec.md` before making any change.
2. Pull before starting work. Push after every change that passes validation.
3. Build one feature at a time. Keep changes small.
4. Units are US customary (lb, in, ft, min). Label every number shown to the user.
5. Rerun the validation cases in `spec.md` after every change, and report which passed and which failed.
6. Never resolve a merge conflict on your own. Explain both versions, recommend a combination, and wait for the student's approval.
7. Keep the app beginner friendly: simple screens, few buttons, clear labels.

## Prompt Logging (REQUIRED)

Every student keeps their own prompt log. Graders read these logs.

1. Identify the student by running `git config user.name` and `git config user.email`. If it is unclear which GitHub username that is, ask the student.
2. The log lives at `prompt-logs/<github-username>.md`. Create it if it does not exist.
3. For every prompt the student gives you, append one entry with:
   - the date and time
   - the prompt, copied **word for word**
   - a short summary of what you did or answered
   - the files you changed (or "none")
4. Append only. Never edit or delete earlier entries.
5. Write only to the current student's log, never a teammate's.
6. Log every prompt, including questions and tiny tasks. Log it in the same commit as the work it produced.
7. Replace any password, token, or key with `[REDACTED]`.

Note for Codex users: Codex reads this file only when it starts. Restart Codex after this file changes.
