-- Copy-edit two learner-facing A1/A2 theory explanations.
-- Text-only updates: preserve lesson IDs, structure, and learner progress.
UPDATE lesson_theory
SET sections_json = replace(
  sections_json,
  'В предложениях-предложениях и просьбах some тоже возможно',
  'В вопросах-предложениях и просьбах some тоже возможно'
)
WHERE lesson_id = 30
  AND level = 'A1'
  AND instr(sections_json, 'В предложениях-предложениях и просьбах some тоже возможно') > 0;

UPDATE lesson_theory
SET sections_json = replace(
  sections_json,
  'для договорённости можно use Present Continuous',
  'для договорённости можно использовать Present Continuous'
)
WHERE lesson_id = 34
  AND level = 'A2'
  AND instr(sections_json, 'для договорённости можно use Present Continuous') > 0;
