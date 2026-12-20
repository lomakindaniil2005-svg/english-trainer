-- Complete dialogue practice coverage at both ends of the CEFR course.
-- Content-only seed: no learner records or existing scenarios are modified.
INSERT OR IGNORE INTO dialogue_scenarios
  (scenario_key,cefr_level,title,title_ru,description,goal,sort_order,active)
VALUES
  ('pre_a1_basic_contact','PRE-A1','A first hello','Первое знакомство',
   'Поздоровайся, назови имя, ответь на простой вопрос и попрощайся.',
   'Обменяться несколькими базовыми репликами с опорой на короткие формулы.',0,1),
  ('pre_a1_basic_contact','PRE-A1','A first hello','Первое знакомство',
   'Поздоровайся, назови имя, ответь на простой вопрос и попрощайся.',
   'Обменяться несколькими базовыми репликами с опорой на короткие формулы.',0,1);

INSERT OR IGNORE INTO dialogue_turns
  (scenario_key,turn_number,speaker,bot_message,task_ru,expected_answer,accepted_answers_json,hint,feedback)
VALUES
  ('pre_a1_basic_contact',1,'Sam','Hello! What is your name?','Поздоровайся и представься, используя учебное имя Alex.','Hello! My name is Alex.','["Hi! I’m Alex.","Hello, I’m Alex."]','Начни с Hello или Hi. Затем используй My name is… или I’m…','Good. You greeted the person and gave your name.'),
  ('pre_a1_basic_contact',2,'Sam','Nice to meet you, Alex.','Ответь на приветствие.','Nice to meet you too.','["Nice to meet you!","You too."]','Повтори фразу Nice to meet you и добавь too.','That is a polite, simple reply.'),
  ('pre_a1_basic_contact',3,'Sam','How are you?','Коротко скажи, как ты.','I’m fine, thank you.','["I am fine, thanks.","I’m good, thanks."]','Используй I’m + простое прилагательное.','Good. You answered a basic personal question.'),
  ('pre_a1_basic_contact',4,'Sam','Goodbye, Alex!','Попрощайся.','Goodbye! See you!','["Bye!","Goodbye!"]','Выбери короткую формулу прощания: Goodbye или Bye.','Well done. You completed a first short exchange.')
