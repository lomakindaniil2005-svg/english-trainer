# Adaptive Learning Engine — research and implementation plan

Status: research-backed design; not yet merged or deployed.
Branch: `feature/adaptive-learning-engine`

## Executive decision

Do not copy a guessed “Duolingo formula”. Public sources expose two related but distinct ideas:

1. **Memory scheduling**: Duolingo published Half-Life Regression (HLR) in 2016. It estimates a learner–lexeme memory half-life and predicts recall probability.
2. **Adaptive exercise selection**: Birdbrain is described as predicting the probability that a learner answers an exercise correctly from learner proficiency and exercise difficulty, then selecting the next exercises dynamically.

For Lera English, keep these concerns separate:
- a spaced-repetition scheduler for *when* a word/skill should return;
- a learner/exercise model for *what* task should appear next;
- a curriculum path that controls *what is eligible to be taught*.

Recommended first production-grade iteration: use a maintained, open-source FSRS scheduler (MIT-licensed TypeScript implementation) only after confirming Cloudflare Workers compatibility and the D1 persistence model; build a small, explainable Birdbrain-inspired IRT selector in the Worker. If the dependency/runtime check fails, use a small pure-JavaScript scheduler implementation with a documented model version. Do not silently substitute the current heuristic and call it FSRS/HLR.

## What Duolingo has actually published

### A. Half-Life Regression (HLR), 2016

Paper: Burr Settles and Brendan Meeder, “A Trainable Spaced Repetition Model for Language Learning”, ACL 2016.
- Paper: https://research.duolingo.com/papers/settles.acl16.pdf
- Original MIT-licensed code/data: https://github.com/duolingo/halflife-regression

The paper models the probability of recalling a lexeme after elapsed time:

`p = 2^{-\Delta/h}`

- `p`: predicted probability of correct recall;
- `Δ`: elapsed time since the item was last practiced;
- `h`: memory half-life.

The estimated half-life is:

`h_hat = 2^(Θ · x)`

- `x`: feature vector from the learner's history with that lexeme;
- `Θ`: weights learned from historical practice data.

The paper's training objective combines recall-probability error, half-life error, and L2 regularization:

`L = (p - p_hat)^2 + α(h - h_hat)^2 + λ||Θ||²`

Published features include counts of exposures, correct recalls, incorrect recalls, and lexeme-specific indicators. The model was trained on large-scale Duolingo logs; its fitted weights are not a magic universal constant. We must not claim to reproduce Duolingo's exact production scheduler merely by copying the equation.

The paper reports a 45%+ reduction in recall-prediction error versus several baselines and a 12% improvement in daily engagement in an operational user study. These are results from their historical dataset and experiments, not guaranteed outcomes for Lera English.

### B. Birdbrain / adaptive exercise selection

An IEEE Spectrum interview with Birdbrain contributors describes the original system as a logistic-regression / item-response-theory-style model. It estimates:
- learner ability/proficiency;
- exercise difficulty, assembled from features such as exercise type and vocabulary;
- probability of a correct answer.

A conceptual form is:

`P(correct) = sigmoid(ability - difficulty)`

After an answer, the relevant learner and item estimates are updated with a small stochastic-gradient step. The session generator uses these estimates to choose the next exercises. This is separate from the HLR forgetting curve.

The 2023 Duolingo Method white paper says Birdbrain dynamically generates personalized practice and resurfaces content more often shortly after first learning, then less often when the learner consistently demonstrates knowledge. It also describes desirable difficulty: tasks just beyond effortless performance, with difficulty reduced when the learner repeatedly fails.

Sources:
- https://spectrum.ieee.org/duolingo
- https://duolingo-papers.s3.amazonaws.com/reports/Duolingo_whitepaper_duolingo_method_2023.pdf

## Open-source scheduler options

### 1. Duolingo HLR
Repository: https://github.com/duolingo/halflife-regression
License: MIT (repository README).
Strength: closest publicly documented match to Duolingo's 2016 memory model; language-learning-oriented features.
Limitation: needs practice-history training data to fit useful weights. The original model and its historical weights should not be mistaken for Duolingo's current private Birdbrain implementation.

### 2. FSRS
TypeScript repository: https://github.com/open-spaced-repetition/ts-fsrs
Algorithm reference: https://github.com/open-spaced-repetition/awesome-fsrs/wiki/The-Algorithm
License: MIT.
Strength: actively maintained scheduler, explicit memory state (difficulty, stability, retrievability), review grades, parameter optimization from review logs.
Runtime caution: current ts-fsrs v6 README says Node.js >=24. Cloudflare Workers are not a Node.js server; verify bundle/runtime compatibility before adding this package. If it is not compatible or inflates the Worker unreasonably, port/pin a compatible pure-JS implementation and preserve upstream license notices.

### 3. Older fsrs.js
Repository: https://github.com/open-spaced-repetition/fsrs.js
The maintainers recommend migrating to ts-fsrs; do not choose it for a new integration unless a compatibility test demonstrates a concrete advantage.

## Audit of the current Lera implementation

The currently inspected Worker branch contains this success interval heuristic:

`halfLifeHours = min(720, 2^(0.6 + 0.55·repetitions + 0.25·correctStreak))`
`intervalHours = max(12, round(halfLifeHours · 0.415))`

On an incorrect answer it resets the correct streak and schedules another attempt in 10 minutes.

This is a simple hand-tuned exponential heuristic. It is **not** the published HLR model and is **not** FSRS:
- it does not calculate elapsed-time recall probability;
- it does not represent item difficulty or memory stability independently;
- it does not use a review grade beyond correct/incorrect;
- it does not account for exercise modality, hints, or item-specific difficulty;
- the same repetitions/streak produce the same interval for all words;
- the app's direct progress endpoint can mark a word learned and schedule it for one day without the same review logic.

The existing database already has useful foundations: `user_word_progress`, `user_exercise_events`, `user_skill_state`, lesson sessions, and timestamps. Do not replace these tables or erase user progress.

## Proposed Lera design

### Layer 1 — memory scheduler (word and grammar-skill review)

Use FSRS as the first scheduler candidate because it has an explicit memory state and a maintained open implementation. Persist a model version with each item state. A card should be a learning target, not necessarily just a string:
- word + meaning/sense;
- phrase/collocation;
- grammar construction;
- listening distinction or pronunciation target.

Map exercise evidence to review ratings:
- **Again**: incorrect, no recall, or answer required revealing the answer;
- **Hard**: correct only after a hint / substantial effort / very slow recall;
- **Good**: correct without hint at ordinary response time;
- **Easy**: correct confidently and unusually fluently, but only when the exercise type allows this inference.

Do not infer Easy from a fast multiple-choice tap. Response-time thresholds must be calibrated separately by task type and device; initially use correctness and hint usage as the reliable signals.

### Layer 2 — learner/exercise model (Birdbrain-inspired)

Maintain learner proficiency per skill and exercise difficulty per task/item. Start with a simple logistic model:

`P(correct) = 1 / (1 + exp(-(ability - difficulty)))`

Features for difficulty may include:
- exercise type (recognition, typed recall, listening, cloze, sentence production);
- CEFR band and target skill;
- word/grammar item difficulty;
- number of distractors and scaffold level;
- whether the item is new or previously practiced.

Update ability and difficulty conservatively after each answer. Use regularization and sensible bounds. Do not train a large ML model until there is enough clean, labeled interaction data.

### Layer 3 — lesson/session generator

A short session should mix:
- due reviews with low predicted retrievability;
- a small amount of new curriculum content;
- targeted remediation for recent mistakes;
- previously learned items in a different modality/context;
- a small number of appropriately challenging tasks.

Initial policy to test (not a Duolingo-reported constant):
- protect the curriculum prerequisite order;
- prioritize overdue items, then recent repeated mistakes;
- keep a balanced mix of recognition and active recall;
- select a challenge task whose predicted success is neither trivial nor discouraging (initial experiment band: 65–85%);
- lower scaffolding only after demonstrated success;
- revisit a learned word in a new sentence/listening task before treating it as mastered.

The exact mix and target probability must be tuned with Lera usage data and retention checks, not treated as universal truth.

## D1 data and migration requirements

Before any migration, compare the live D1 schema with the checked-in migrations and the production Worker version. The current checked-in schema is not necessarily the complete live schema.

Preserve current fields and progress. Add only nullable/defaulted fields in an additive migration, after checking names and compatibility. Candidate state fields for each user-target pair:
- `scheduler_version`;
- `stability`;
- `difficulty`;
- `scheduled_days`;
- `elapsed_days`;
- `last_reviewed_at`;
- `next_review_at` (already present);
- `repetitions` and `correct_streak` (already present);
- `lapses`;
- `state_json` for forward-compatible scheduler state if needed.

Keep an immutable attempt/event log containing:
- user, target, exercise, modality, correctness;
- answer time and elapsed time;
- hint/reveal usage;
- answer/expected answer where safe and useful;
- event timestamp;
- scheduler version and rating used.

Avoid storing raw voice recordings unless explicitly needed and consented to; store assessment summaries, not unnecessary audio.

## Rollout plan

1. **Read-only audit**: inspect live D1 tables, all progress-writing endpoints, bot and Mini App flows, and deployment branch/version.
2. **Model spike**: test FSRS package in the actual Cloudflare Worker build target; measure bundle size and verify deterministic scheduling.
3. **Pure scheduler tests**: first review, Again/Hard/Good/Easy, overdue review, repeated lapses, timezone boundaries, migration of legacy progress.
4. **Additive migration**: only after schema audit; no deletion/rebuild of progress tables.
5. **Shared service**: one Worker function used by both Telegram and Mini App; clients never calculate due dates independently.
6. **Shadow mode**: calculate new due dates without changing the learner's visible schedule; compare against current heuristic for a controlled period.
7. **Gradual activation**: enable for a small cohort; track next-day/7-day/30-day recall and lesson completion.
8. **Production deployment**: only after tests and explicit approval.

## Acceptance criteria

- Telegram and Mini App read and update the same scheduler state through the Worker.
- The same answer event cannot be counted twice.
- Correctness, hints, and modality are captured consistently.
- Failed items return soon, but do not trap a learner in an endless identical question.
- Successful items spread out according to the selected scheduler.
- A word is not marked mastered based on one recognition tap.
- Existing learner progress survives migration.
- Every schedule decision can be explained from stored state and model version.
- No paid inference API or recurring external service is required for basic scheduling.

## Curriculum references

- Oxford 3000/5000: https://www.oxfordlearnersdictionaries.com/about/wordlists/oxford3000-5000
- CEFR level descriptions: https://learnenglish.britishcouncil.org/level/understand-your-english-level
- Duolingo Method white paper: https://duolingo-papers.s3.amazonaws.com/reports/Duolingo_whitepaper_duolingo_method_2023.pdf

Oxford describes the Oxford 3000 as core vocabulary aligned to CEFR A1–B2, selected using corpus frequency and relevance to learners. CEFR itself describes communicative abilities, not a mandatory list of grammar points; therefore the Lera syllabus should be outcome-led and use Oxford lists as a vocabulary control, not as the course sequence by themselves.


## Implementation status — branch `feature/adaptive-learning-engine-v2`

This branch is based on the current `main`, not the earlier pronunciation feature branch.

Implemented in this branch:
- Pinned `ts-fsrs@5.2.3` (MIT) and use its FSRS-6 implementation with fixed, reproducible scheduling (fuzz disabled), 90% requested retention, 365-day cap, and short learning/relearning steps.
- Added a shared Worker module that serializes FSRS card state into D1-safe JSON and restores legacy rows conservatively from their last known review/due dates.
- Lesson answer handling now schedules Again/Good (Hard when an explicit hint flag is supplied), persists the FSRS state and scheduler version, and keeps the existing progress counters.
- Manual “learned” action no longer fabricates a successful spaced-repetition review; it initializes a new card with a short first due interval.
- Added a Birdbrain-inspired logistic success estimate using smoothed per-word learner accuracy and exercise-type difficulty. The session generator selects among permitted exercise types near a target success probability, rather than always cycling through the same fixed type order.
- Added Node test coverage for initial card state, correct/incorrect review scheduling, hinted responses, and adaptive exercise selection.

Not yet done:
- The migration has not been run against live D1.
- GitHub Actions passed the adaptive unit tests and Cloudflare Worker bundle dry-run; a deployed Worker runtime and staging-D1 integration test are still pending.
- Telegram and Mini App flows have not been end-to-end tested against this branch.
- The Mini App records per-question response time and sends it with each answer; response time is stored for later calibration, but is not yet used to infer FSRS grades.
- Birdbrain-style item difficulty is currently a conservative exercise-type prior, not a trained model. The model must be calibrated from clean review logs before any claim of personalization quality.
- No production deployment has occurred.

Live D1 was inspected read-only: `user_word_progress` currently has 40 rows (5 with a scheduled review), `user_exercise_events` has 5 rows, and `user_skill_state` has 5 rows / 5 attempts. The additive migration adds only two nullable/defaulted scheduler metadata columns and a due index; it does not delete or rewrite learner progress.


### Interface coverage boundary

The current FSRS scheduling integration is called by the Mini App lesson-session answer endpoint. The native Telegram `/study` command still sends a daily word list and does not yet create graded recall events; Telegram voice replies are pronunciation attempts, not vocabulary-recall grades. The shared scheduler module is ready to be called from those flows, but native Telegram review-session integration is a separate follow-up and must be completed before claiming identical adaptive lesson behavior in both interfaces.

## Telegram integration update — 2026-12-18

The Telegram `/study` path now uses the same FSRS scheduler as Mini App lesson answers.

- `/study` selects an overdue review first, then an unseen/new vocabulary item, subject to the daily target.
- Each Telegram prompt is a four-option meaning-recall task (fewer options only if the vocabulary pool is small).
- Session and answer options are persisted in `telegram_review_sessions`; callback payloads contain only a session UUID and option index.
- A conditional update claims each answer once, preventing duplicate callback delivery from changing progress twice.
- Answers update `user_word_progress` with the shared FSRS card state/version and also write `user_exercise_events` and `user_skill_state`.
- Correct answers award XP and update the daily word log/assignment and streak; incorrect answers reduce hearts and are scheduled for earlier review.
- Voice pronunciation assessment remains separate and does not advance vocabulary FSRS state by itself.

The additive migration `20261218_telegram_review_sessions.sql` is committed, and `schema.sql` includes the table for fresh databases. The migration has not been applied to any live database. Automated tests cover answer normalization/options; full staging D1 + Telegram end-to-end testing remains a release gate. The Mini App's rich lesson flow and Telegram's concise multiple-choice flow intentionally differ in UI while sharing learner memory state and scheduling.