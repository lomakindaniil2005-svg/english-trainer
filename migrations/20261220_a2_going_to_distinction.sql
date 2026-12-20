-- Clarify the two different structures that look like "going to".
-- A2 lesson 34: distinguish the future-intention pattern from Present Continuous + destination.
UPDATE lesson_theory
SET common_errors_json = replace(
  common_errors_json,
  'После am going to нужна базовая форма глагола; для договорённости можно использовать Present Continuous.',
  'В конструкции будущего намерения be going to + verb после going to нужна базовая форма глагола: I am going to visit London. Но I am going to London — это Present Continuous от go с указанием направления: Я еду в Лондон.'
)
WHERE lesson_id = 34
  AND level = 'A2'
  AND instr(
    common_errors_json,
    'После am going to нужна базовая форма глагола; для договорённости можно использовать Present Continuous.'
  ) > 0;
