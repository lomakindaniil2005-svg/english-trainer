# Stage 5 — A1 source overlap and import decision

Status: repository inspection complete; no curriculum rows imported.

## Decision

Do not import the supplied A1 section as 54 new lesson rows or 96 new vocabulary rows. Current main already has an ordered A1 path with 17 lessons in migration 20261218_a1_course_v2.sql, plus six activity steps per lesson. The source slice would collide semantically with that path and create parallel versions of the same beginner material.

The source JSON is an authoring and QA artifact, not a release-ready import. Its own metadata marks every item structural_validated; nothing is human_approved.

## Source package facts (verified from the supplied JSON)

- 3 units: Hello!, Family and people, Food and drink.
- 96 lexical entries.
- 54 lesson objects.
- Exercise taxonomy includes vocabulary/grammar tasks and skill tasks: anticipation, true/false, multiple-choice comprehension, dialogue reorder/substitution, free speaking, four reading modes, dictation and template writing.
- The package declares CEFR-J Vocabulary Profile 1.5, CEFR-J Grammar Profile 20180315 and machine-converted CMUdict IPA as sources.
- The authoring bundle describes 31 Python and 48 Node tests, but these have not been run against the current repository in this integration branch.

## Existing A1 overlap

The current A1 sequence already includes unit 1: 1A.1 First contact, 1A.2 Be polite, 1A.3 What’s your name?, 1A.4 I’m… / You’re…, 1A.5 First conversation; unit 9: Family and people; and unit 14: Food and drinks.

Therefore the three source units overlap existing learning outcomes. Their content IDs and exercise IDs cannot be inserted as new production lessons without a semantic deduplication pass and an explicit content migration plan.

## Compatibility findings

The current application schema centres on lessons, vocabulary, lesson_words, course_sections and course_steps. The source package has a richer nested lesson/exercise representation with stable string IDs, per-exercise review status, controlled-vocabulary dependencies, skill labels, rubrics and methodology tags. It is not a drop-in match for the current relational model.

The current path already exposes core, review, listening, dialogue, test and legendary steps. This gives a safer integration route: preserve the existing course path and add a versioned skill-content layer or extend existing lesson activity payloads only after the current read/write contract and learner-progress invariants are documented.

## Required next steps before any data migration

1. Preserve the source JSON and authoring generator as versioned build artifacts; do not mark content approved.
2. Run the supplied Python and Node test suites in an isolated branch/environment, adapting dependencies only where required.
3. Build a deterministic mapping report from source unit/lesson IDs to existing A1 lesson IDs; flag duplicate outcomes, vocabulary and examples.
4. Validate every exercise type against the current Worker API and Mini App renderer. Do not silently drop unsupported types.
5. Keep open speaking and writing rubric-based; never convert them into single-answer auto-marked exercises.
6. Add staging tables or a versioned content payload only if the existing learner-progress model can remain untouched.
7. Test export/import idempotency, row counts, foreign keys, rollback and replay on a non-production D1 database.
8. Require human linguistic/methodological approval before any item enters the active learning path.

## Safety boundary

No D1 migration has been applied, no learner progress has been changed, and no Worker deployment has been made by this work.
## Validation run on the supplied artifact

A direct JSON inspection confirmed 3 units, 96 lexical entries, 54 lessons and 731 exercises. Lesson, lexical and exercise IDs are unique. All 731 exercises are marked structural_validated. For the six closed-choice types checked (choose_ru, choose_en, choose_form, choose_sentence, choose_answer and true_false), option counts and answer membership are consistent: four options for single-choice and two for true/false. Free-speaking and template-writing tasks have null single-answer keys, as expected.

The supplied Python unit suite was attempted from the uploaded bundle, but it cannot start because the archive does not include its required open-data files: data/open/cefrj-vocabulary-profile-1.5.csv (and the builder also expects the Octanove CSV). This is a packaging/dependency gap, not a passing test result. The full 31-test claim remains unverified until the exact licensed source datasets or a documented fixture strategy are available.

## Worker/Mini App compatibility check

A targeted scan of current main's Worker entrypoint found no handlers/renderers for the source exercise identifiers write_template, read_skim, read_scan, read_gist, read_study, speak_free, anticipate or dictation. The existing course path exposes activity-step categories (core, review, listening, dialogue, test, legendary), but those are not equivalent to the source package's individual exercise schemas. In particular, adding database rows alone would not make these tasks usable in the Mini App. A renderer/API contract and tests must be implemented before importing any of those task types.
