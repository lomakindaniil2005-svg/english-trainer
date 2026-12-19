-- Improve example sentences that are too abstract or unnatural for beginner learners.
-- This is a data-only correction; it preserves vocabulary IDs and learner progress.

UPDATE vocabulary
SET example_sentence = CASE word
      WHEN 'letter' THEN 'This is the letter A.'
      WHEN 'spell' THEN 'Can you spell your name?'
      WHEN 'zero' THEN 'The score is zero.'
      WHEN 'nineteen' THEN 'Nineteen people are here.'
      ELSE example_sentence
    END,
    example_translation = CASE word
      WHEN 'letter' THEN 'Это буква A.'
      WHEN 'spell' THEN 'Можешь произнести своё имя по буквам?'
      WHEN 'zero' THEN 'Счёт — ноль.'
      WHEN 'nineteen' THEN 'Здесь девятнадцать человек.'
      ELSE example_translation
    END
WHERE (level = 'PRE-A1' AND word IN ('letter', 'spell'))
   OR (level = 'A1' AND word IN ('zero', 'nineteen'));
