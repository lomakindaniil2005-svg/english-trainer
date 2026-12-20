-- Make constrained A1/A2 dialogue prompts explicit where answers are checked by exact matching.
-- This prevents learners from being asked open questions with hidden expected details.
UPDATE dialogue_turns
SET task_ru='Представься, используя учебное имя Alex, и спроси, как зовут собеседника.'
WHERE scenario_key='a1_first_meeting' AND turn_number=1;

UPDATE dialogue_turns
SET task_ru='Скажи, что ты из России или Нидерландов, и задай встречный вопрос.'
WHERE scenario_key='a1_first_meeting' AND turn_number=2;

UPDATE dialogue_turns
SET task_ru='Скажи, что ты студент или работаешь в бизнесе, затем задай встречный вопрос.'
WHERE scenario_key='a1_first_meeting' AND turn_number=3;

UPDATE dialogue_turns
SET task_ru='Назови учебное имя Alex Smith, указанное в бронировании.'
WHERE scenario_key='a2_hotel_checkin' AND turn_number=2;
