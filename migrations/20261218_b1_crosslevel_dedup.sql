-- Remove B1 lesson assignments for words already taught in A1 or A2.
-- Vocabulary rows and learner progress remain intact; the terms stay available for spaced review.
DELETE FROM lesson_words
WHERE lesson_id IN (SELECT id FROM lessons WHERE level='B1' AND unit_number BETWEEN 2 AND 11)
  AND vocabulary_id IN (
    SELECT higher.id
    FROM vocabulary higher
    WHERE higher.level='B1'
      AND EXISTS (
        SELECT 1
        FROM vocabulary lower
        JOIN lesson_words lower_lw ON lower_lw.vocabulary_id=lower.id
        JOIN lessons lower_lesson ON lower_lesson.id=lower_lw.lesson_id
        WHERE lower.word=higher.word
          AND lower_lesson.level IN ('A1','A2')
      )
  );

UPDATE vocabulary
SET source='Повторение ранее изученной лексики; не новая единица'
WHERE level='B1'
  AND EXISTS (
    SELECT 1
    FROM vocabulary lower
    JOIN lesson_words lower_lw ON lower_lw.vocabulary_id=lower.id
    JOIN lessons lower_lesson ON lower_lesson.id=lower_lw.lesson_id
    WHERE lower.word=vocabulary.word
      AND lower_lesson.level IN ('A1','A2')
  );
