# Curriculum coverage audit — 2026-12-18

## Purpose and standard

The product target is a guided path from absolute beginner to highly proficient, near-native use. CEFR C2 is the highest CEFR level; it is not a certification of native-speaker status. The course should therefore describe its outcome as **C2 / near-native communicative control**, not "guaranteed native".

Use the Council of Europe's *CEFR Companion Volume (2020)* as the learning-outcome framework, not as a ready-made syllabus. It adds descriptors for mediation, online interaction, phonological control, and plurilingual/pluricultural competence, alongside the four communicative modes (reception, production, interaction, mediation).

Primary references:
- Council of Europe, CEFR Companion Volume: https://rm.coe.int/cefr-companion-volume-with-new-descriptors-2020/16809ea0d4
- Council of Europe, CEFR descriptors: https://www.coe.int/en/web/common-european-framework-reference-languages/cefr-descriptors
- Council of Europe, mediation: https://www.coe.int/en/web/common-european-framework-reference-languages/mediation

Lexical reference material already supplied in the project:
- The Oxford 3000 by CEFR level (A1–B2).
- The Oxford 5000 by CEFR level (additional B2–C1 vocabulary).
These lists are lexical coverage references, not a complete course and not a C2 vocabulary list. Topic grouping, order, examples, explanations and practice design remain author-created.

## Production snapshot

Current active course lessons and vocabulary links in production D1:

| Level | Lessons | Linked vocabulary items | Current note |
|---|---:|---:|---|
| Pre-A1 | 4 | 20 | Four original foundation lessons; needs more phonics/listening practice |
| A1 | 17 | 219 | Broad beginner topics; some lessons are too large |
| A2 | 8 | 86 | Underdeveloped grammar and vocabulary coverage |
| B1 | 11 | 784 | Very uneven: several lessons contain 80–115 words |
| B2 | 6 | 104 | Too few units for a full upper-intermediate course |
| C1 | 10 | 81 | Good topic breadth, but lexical depth is thin |
| C2 | 4 | 20 | Introductory C2 track only; not yet a full mastery course |

Additional facts:
- 2,124 exercise-bank items exist: 1,038 recognition, 1,038 translation, 48 sentence-translation.
- All 1,038 recognition items now have valid JSON, exactly four unique options, and exactly one correct answer.
- The full exercise bank remains tagged `auto_generated_review`. Structural checks do not equal expert linguistic review; do not expose the bank as teacher-approved.
- B1 vocabulary examples have translations filled for all 811 B1 records. These were machine-generated and editorially post-processed; native-speaker review is still required.
- Current guided dialogues cover five levels/scenarios; the bank needs wider topic and pragmatic coverage.
- Spaced repetition and IRT-lite are implemented, but the new per-skill memory/difficulty tables were empty at the latest audit. Personalisation must not be overstated until real learner data accumulates.

## Priority gaps

1. **A2 grammar and communicative breadth** — expand past events, future plans, comparatives/superlatives, countable/uncountable nouns, quantifiers, modals for advice/obligation, present perfect introduction, infinitive/gerund patterns, and functional requests.
2. **B1 lesson size** — split large vocabulary units into manageable sessions. A lesson with 80–115 new lexical items is not an appropriate single Duolingo-style learning dose. Preserve source grouping but deliver small, sequenced chunks with retrieval practice.
3. **B2 breadth** — add conditionals, passive/reporting structures, modal deduction, relative clauses, complex noun phrases, stance/hedging, collocations, argumentation, and workplace/academic interaction.
4. **C1 depth** — develop register, discourse cohesion, collocation, idiom, pragmatic inference, irony, rhetorical structure, synthesis and mediation. Eight new words per lesson is only a starting point.
5. **C2 mastery** — add nuanced register shifts, understatement, irony/sarcasm, idiomatic and metaphorical language, allusion, dialect/variety awareness, editorial judgement, complex mediation, and sensitive intercultural communication. The current four lessons are a short introduction only.
6. **Pronunciation and listening** — move beyond speech-to-text transcription. Add sound articulation, stress, rhythm, connected speech, intonation, listening discrimination and comprehensibility assessment. Do not claim phoneme-level scoring until implemented and validated.
7. **Assessment** — distinguish first-attempt accuracy, retries, hints and final mastery. Progression must not treat "eventually correct after unlimited retries" as independent mastery evidence.
8. **Exercise QA** — check meaning, acceptable answer variants, grammar, distractor plausibility, level fit, ambiguity and translation naturalness. Keep generated content hidden until review.

## Target lesson design

A standard lesson should normally introduce 6–10 new lexical items (fewer for Pre-A1 and dense C-level distinctions), one main grammar/pragmatic objective, and one concrete communicative outcome. The six activity types remain:
- core instruction and guided practice;
- spaced review;
- listening;
- dialogue / interaction;
- independent checkpoint;
- optional mastery challenge.

Every lesson should include:
- measurable "can do" outcome;
- concise Russian-language explanation at lower levels, increasingly English-rich at higher levels;
- natural examples and translations;
- typical learner errors;
- controlled practice and meaningful production;
- listening/speaking/reading/writing opportunities across the unit;
- retrieval and spaced review;
- clear evidence required to unlock the next step.

## Quality gates before release

- Source and level recorded for lexical items; distinguish Oxford-listed words from author-created topic/order.
- No duplicate headwords at the same CEFR level unless a distinct sense or phrase is deliberately modelled.
- Every vocabulary item has a natural example and reviewed translation.
- Grammar questions have exactly one correct option unless explicitly marked multi-answer.
- Recognition items have four unique, plausible distractors and exactly one correct answer.
- Sentence tasks accept documented equivalent answers or use a transparent rubric.
- CEFR level is based on communicative demand, not merely a difficult word.
- End-of-unit assessment includes unseen transfer tasks, not only repeated prompts.
- Production E2E tests cover Telegram bot and Mini App parity.

## Release policy

Do not mark auto-generated items as approved simply because SQL/JSON checks pass. Use separate statuses for structural validation, machine-assisted linguistic review, and human editorial approval. Keep the existing approved course path separate from unreviewed content. A production database backup is required before each content migration.
