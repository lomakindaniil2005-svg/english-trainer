# Learning methodology and product rules

This document is the product contract for the learning experience. Telegram and the Mini App must teach the same course and share the same progress.

## 1. Learning journey

1. **Placement** estimates a starting point. It is provisional and must not permanently block easier material.
2. **Orientation** explains the lesson goal and the small set of skills the learner will practise.
3. **Teaching** presents a concise explanation, examples, and common errors before assessment.
4. **Guided recognition** connects a new English form with its meaning.
5. **Active recall** asks the learner to retrieve the English form from meaning, without showing the answer.
6. **Context** checks whether the learner can use the word or rule in a sentence.
7. **Listening and pronunciation** use actual audio, not a text label pretending to be audio.
8. **Feedback** explains why an answer is right or wrong and points to the relevant rule/example.
9. **Mastery check** tests the objective without hints. A lesson is passed only when the configured mastery threshold is met.
10. **Spaced review** brings back weak and due skills at increasing intervals; new material must not crowd out due reviews.

## 2. Lesson composition

A normal core lesson should be short and predictable:
- a small, bounded set of target words (currently up to five);
- recognition before active recall;
- no more than two context/cloze applications;
- no more than two listening items in the same lesson;
- the lesson's grammar question(s) placed between recognition and recall/application;
- a short explanation before the first question when lesson theory exists.

A test is assessment, not teaching: it uses active recall and grammar/context items, and does not expose translations or hints. A review lesson selects only due skills and varies the retrieval demand using the learner's recent success. A listening lesson contains only listening items.

## 3. Hints and feedback

- A hint may narrow the strategy, point to a rule, or remind the learner of a grammatical pattern.
- A hint must never contain the expected answer, a translation that uniquely identifies it, or a completed sentence.
- Cloze prompts must hide the target as a whole word/phrase.
- After submission, reveal the correct answer and a concise explanation.
- Record hint use so a hinted success is not treated as independent mastery.

## 4. Exercise quality

- Distractors must be valid alternatives from the same semantic/grammatical class and approximately the same CEFR band.
- Exactly one option is correct; duplicate options are removed.
- Listening prompts must actually play/send the target audio. If audio fails, report a delivery error and do not mark the item as a listening success.
- A word should be encountered in more than one retrieval mode before it is treated as learned.
- Randomization may shuffle options, but must not randomize the pedagogical order of stages.

## 5. Progression and mastery

- CEFR is a coarse placement/progression estimate, not a label inferred from a single vocabulary quiz.
- Unlocking must follow the course dependency graph and lesson mastery, not merely the existence of activity rows.
- Errors return for retrieval after a short delay, then enter the spaced-review schedule.
- XP, streaks, hearts, and leaderboards are motivational metadata. They must never substitute for evidence of learning or prevent access to instruction.
- The system must preserve the learner's existing progress when course logic changes.

## 6. Shared behavior

Telegram and Mini App must use the same session API, exercise order, answer checking, feedback, retry behavior, and progress records. The interface may differ, but the pedagogy and result must not.

## 7. Release acceptance checklist

- [ ] Every new lesson has a clear learning goal and a teaching explanation, or an explicit fallback.
- [ ] No pre-answer hint reveals the target.
- [ ] New words are first introduced, then actively recalled, then applied in context where data supports it.
- [ ] Listening items deliver actual audio.
- [ ] Distractors are plausible and unique.
- [ ] Grammar is taught before its assessment.
- [ ] Tests contain no teaching hints.
- [ ] Due review is prioritized without repeating already-mastered items unnecessarily.
- [ ] Telegram and Mini App produce the same session plan and scoring.
- [ ] Existing sessions and learner history remain intact during releases.
