-- Remove context-dependent alternatives from existing grammar checkpoints.
-- Content-only updates; no learner progress or account data is touched.
UPDATE lesson_grammar_questions
SET prompt='She normally ___ to work at eight.',
    explanation='Use Present Simple for a regular routine. Normally signals a habitual action; with she, add -s: goes.'
WHERE id=14 AND lesson_id=33;

UPDATE lesson_grammar_questions
SET prompt='He normally ___ up at seven.',
    explanation='Use Present Simple for a regular routine. Normally signals a habit; with he, add -s: gets up.'
WHERE id=16 AND lesson_id=35;

UPDATE lesson_grammar_questions
SET prompt='I ___ three reports so far this week.',
    explanation='So far this week refers to an unfinished time period and results up to now, so use Present Perfect: have finished.'
WHERE id=22 AND lesson_id=41;

UPDATE lesson_grammar_questions
SET prompt='He said he ___ busy then, but he is free now.',
    explanation='Then places the reported state in the past, so use was. The later clause confirms that this state has ended.'
WHERE id=27 AND lesson_id=4;

UPDATE lesson_grammar_questions
SET prompt='She was appointed ___ first woman to lead the department.',
    correct_answer='the',
    explanation='Use the before an ordinal expression such as the first woman.'
WHERE id=38 AND lesson_id=46;
