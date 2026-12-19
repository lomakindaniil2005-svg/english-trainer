-- A1-A2 language-quality corrections from the course content audit.
-- Data-only updates: preserve vocabulary IDs, lesson IDs and learner progress.

UPDATE vocabulary
SET example_sentence = CASE word
      WHEN 'nine' THEN 'The bus arrives at nine.'
      WHEN 'thirty' THEN 'My father is thirty years old.'
      WHEN 'sleep' THEN 'I sleep for eight hours.'
      ELSE example_sentence
    END,
    example_translation = CASE word
      WHEN 'nine' THEN 'Автобус прибывает в девять.'
      WHEN 'thirty' THEN 'Моему отцу тридцать лет.'
      WHEN 'sleep' THEN 'Я сплю восемь часов.'
      ELSE example_translation
    END
WHERE (level = 'A1' AND word IN ('nine', 'thirty'))
   OR (level = 'A1' AND word = 'sleep');

-- Distinguish transport collocations instead of implying one universal rule for all vehicles.
UPDATE lesson_theory
SET sections_json = replace(
  sections_json,
  'At указывает точку или место встречи; in — внутри пространства; on — на поверхности или на транспорте типа a bus/train; to показывает направление к месту: go to the station. В устойчивых сочетаниях предлог лучше запоминать вместе с выражением.',
  'At часто указывает на конкретное место или точку встречи: at the station. In — внутри пространства или транспортного средства: in the room, in a car. On — на поверхности, а также в обычных сочетаниях с общественным транспортом: on the bus, on the train. To показывает направление: go to the station. Предлоги места зависят от значения и устойчивого сочетания.'
)
WHERE lesson_id = 34 AND level = 'A2'
  AND sections_json LIKE '%on — на поверхности или на транспорте типа a bus/train%';

-- Clarify that "I'm going to London" is Present Continuous (a planned arrangement),
-- while "I'm going to go to London" expresses an intention with be going to.
UPDATE lesson_theory
SET common_errors_json = replace(
  common_errors_json,
  'После am going to нужна базовая форма глагола; для договорённости можно use Present Continuous.',
  'В конструкции be going to после going to нужна базовая форма: I''m going to go. Для уже согласованной поездки естественно Present Continuous: I''m going to London tomorrow.'
)
WHERE lesson_id = 34 AND level = 'A2'
  AND common_errors_json LIKE '%для договорённости можно use Present Continuous%';
