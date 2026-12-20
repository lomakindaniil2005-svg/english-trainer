-- Improve a B1 past-perfect example's natural collocation.
-- Text-only correction; preserve lesson identity and learner progress.
UPDATE lesson_theory
SET examples_json = replace(
  examples_json,
  'The film had already finished when we arrived.',
  'The film had already ended when we arrived.'
)
WHERE lesson_id = 6
  AND level = 'B1'
  AND instr(examples_json, 'The film had already finished when we arrived.') > 0;
