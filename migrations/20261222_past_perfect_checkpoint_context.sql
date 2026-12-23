-- Make the Past Perfect checkpoint unambiguous by explicitly marking completion before the audit.
UPDATE lesson_grammar_questions
SET prompt='By the time the audit began, the team ___ all the records and filed the summary.',
    explanation='Past Perfect marks both actions as completed before the later past event (the audit began): the team had reviewed the records and filed the summary.'
WHERE id=36
  AND lesson_id=44
  AND prompt='By the time the audit began, the team ___ the records.';
