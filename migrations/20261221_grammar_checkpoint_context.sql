-- Tighten two remaining grammar checkpoints with context-sensitive answers.
-- Content-only changes; no schema or learner data is modified.
UPDATE lesson_grammar_questions
SET prompt='I ___ at this company since 2020.',
    options_json='["worked","have worked","work"]',
    correct_answer='have worked',
    explanation='Since 2020 marks a period continuing up to now, so use Present Perfect: have worked.'
WHERE id=23 AND lesson_id=12
  AND prompt='I ___ this report already.';

UPDATE lesson_grammar_questions
SET prompt='I watched the whole team leave and lock the office. They ___ stayed inside.',
    options_json='["can''t have","must have","might have"]',
    correct_answer='can''t have',
    explanation='Can''t have + past participle expresses a deduction that a past event was impossible. You watched everyone leave and lock the office, so nobody stayed inside.'
WHERE id=4
  AND prompt='The office is empty and the lights are off. They ___ left already.';
