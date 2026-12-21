# Grammar sequence audit — 2026-12-21

## Scope and evidence

This audit checks the curriculum migrations currently present on `main`, rather than treating the production snapshot in `curriculum-coverage-audit.md` as a live database query. The verified source files are:

- `migrations/20261218_c1_course.sql`
- `migrations/20261218_c1_grammar_questions.sql`
- `migrations/20261218_cefr_depth_lessons.sql`
- `migrations/20261218_full_range_curriculum.sql`
- `migrations/20261218_grammar_checkpoints.sql`

It is a sequence/content audit, not a claim that every migration has been applied to production.

## Verified lesson extensions

The repository includes these later additions beyond the original level snapshots:

| Level | Added units | Grammar focus |
|---|---:|---|
| A2 | 9–10 | Past Simple experiences; future forms and intentions |
| B2 | 7–8 | Second/third/mixed conditionals; reporting claims and passive reporting |
| C1 | 11–12 | Advanced linking/concession; register, collocation and hedging |
| C2 | 5–6 | Irony/understatement/implicature; allusion/euphemism/innuendo |

Pre-A1 currently has four foundational units in the full-range curriculum migration. C2 has six units represented across the original and depth-extension migrations, not four as the older production snapshot reports. These repository counts must not be presented as live production counts without a database read.

## Confirmed sequence overlaps

### 1. C1.9 and C1.12 both teach hedging / calibrated stance

- C1.9 is `c1_hedging` in `20261218_c1_course.sql`.
- C1.12 is `c1_register_collocation_stance` in `20261218_cefr_depth_lessons.sql`, whose explanation and examples again focus on hedging, cautious claims and degrees of certainty.

The later unit adds register and collocation, but its stated grammar focus substantially repeats the earlier hedging objective. The current question for C1.12 tests only the collocation “compelling evidence”, so the lesson objective and scored checkpoint do not fully align.

**Recommended correction:** retain register/collocation as the C1.12 objective, remove hedging as its central grammar label, and make the checkpoint test register-sensitive collocation or a clear register contrast. Keep hedging as retrieval practice from C1.9 rather than a second introduction.

### 2. C1.10 and C1.11 both teach advanced cohesion/linking

- C1.10 is `c1_discourse_cohesion` and already teaches logical transitions.
- C1.11 is `c1_advanced_linking_concession`, explicitly teaching concession and consequence with `thereby`, `whereby`, `notwithstanding` and `albeit`.

C1.11 can legitimately deepen the earlier topic, but the current structure does not state the progression. Its checkpoint tests only `thereby + -ing`, which is already present in the C1.10/C2.3 cohesion material.

**Recommended correction:** define C1.10 as core discourse relations and paragraph-level cohesion; define C1.11 as precision in concessive scope, contrast and clause integration. Replace the repeated single-linker checkpoint with a contextual task that distinguishes concession from consequence.

### 3. C1/C2 progression needs explicit depth, not just repeated labels

The C2 units revisit hedging and rhetorical cohesion already introduced at C1. This is pedagogically reasonable as spiral progression only if C2 requires a higher-order outcome: qualify conflicting evidence, control rhetorical force, adapt register for audience, or synthesize sources. The current unit titles suggest this intent, but the lesson outcomes and checkpoints should make the increased demand observable.

## Other coverage observations

- B2 units 7–8 add two important structures, but the older audit's broader B2 gaps (modal deduction, relative clauses, complex noun phrases, stance/hedging, argumentation) still need a topic-by-topic inventory before adding more lessons.
- A2 units 9–10 close two visible gaps (past experiences and future intentions). They do not by themselves establish complete A2 coverage.
- Pre-A1's four units are a foundation, not a complete phonological path. The existing audit's recommendation to add sound discrimination, stress, rhythm and connected speech remains valid.
- A topic appearing in a lesson title or explanation is not proof that learners practise it across listening, speaking, reading and writing.

## Next implementation order

1. Correct the C1.12 objective/checkpoint mismatch and make hedging retrieval explicit.
2. Differentiate C1.10 from C1.11 by communicative outcome and checkpoint design.
3. Build a full grammar-topic inventory for A1–C2 from all migrations and compare it with a CEFR-informed sequence before adding new content.
4. Keep production claims separate from repository migration coverage; do not infer applied migrations from source files.

No production data, schema, secrets, or deployment configuration is changed by this audit.
