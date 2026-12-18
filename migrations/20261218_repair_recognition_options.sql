-- Repair generated vocabulary-recognition exercises.
-- Idempotent: valid four-option items with exactly one correct answer are left unchanged.
-- Distractors prefer the same part of speech, then the same unit, then the same CEFR band.
UPDATE exercise_bank AS e
SET options_json = (
  SELECT json_group_array(x)
  FROM (
    SELECT e.expected_answer AS x
    UNION ALL
    SELECT x
    FROM (
      SELECT v.translation AS x
      FROM vocabulary AS v
      WHERE v.level = CASE WHEN e.level = 'Intermediate' THEN 'B1' ELSE e.level END
        AND v.translation <> e.expected_answer
      GROUP BY v.translation
      ORDER BY MIN(
        CASE
          WHEN (
            SELECT v2.part_of_speech
            FROM vocabulary AS v2
            WHERE lower(v2.word) = lower(trim(substr(e.prompt, instr(e.prompt, ': ') + 2)))
              AND v2.level = CASE WHEN e.level = 'Intermediate' THEN 'B1' ELSE e.level END
            LIMIT 1
          ) IS NOT NULL
          AND v.part_of_speech = (
            SELECT v2.part_of_speech
            FROM vocabulary AS v2
            WHERE lower(v2.word) = lower(trim(substr(e.prompt, instr(e.prompt, ': ') + 2)))
              AND v2.level = CASE WHEN e.level = 'Intermediate' THEN 'B1' ELSE e.level END
            LIMIT 1
          ) THEN 0
          WHEN v.unit_number = e.unit_number THEN 1
          ELSE 2
        END
      ), random()
      LIMIT 3
    )
  )
)
WHERE e.exercise_type = 'recognition'
  AND (
    CASE
      WHEN json_valid(e.options_json) THEN
        (SELECT COUNT(*) FROM json_each(e.options_json))
      ELSE 0
    END <> 4
    OR NOT EXISTS (
      SELECT 1 FROM json_each(e.options_json) AS option
      WHERE option.value = e.expected_answer
    )
    OR (
      CASE WHEN json_valid(e.options_json) THEN
        (SELECT COUNT(DISTINCT value) FROM json_each(e.options_json))
      ELSE 0 END
    ) <> 4
  );
