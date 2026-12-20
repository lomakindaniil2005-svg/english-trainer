-- Clarify that reported-speech backshift is common, not mechanically mandatory.
-- Text-only update scoped to the B1 reported-speech lesson.
UPDATE lesson_theory
SET sections_json = replace(
  sections_json,
  'Если вводный глагол в прошлом (said/told), время часто сдвигается назад: present simple → past simple; present continuous → past continuous; will → would; present perfect → past perfect. Это называется backshift.',
  'Если вводный глагол в прошлом (said/told), время часто сдвигается назад: present simple → past simple; present continuous → past continuous; will → would; present perfect → past perfect. Это называется backshift. Сдвиг не обязателен, если сообщаемый факт по-прежнему верен или ситуация не изменилась: в таком контексте исходное время можно сохранить. Выбор зависит от смысла и точки зрения говорящего.'
)
WHERE lesson_id = 4
  AND level = 'B1'
  AND instr(sections_json, 'Если вводный глагол в прошлом (said/told), время часто сдвигается назад:') > 0;
