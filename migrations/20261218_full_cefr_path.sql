-- Full CEFR path expansion: A2 -> B1 -> B2.
-- Learner history is retained in archived lesson rows; only course-path links are redirected.

-- A2: replace two broad legacy lessons with eight focused units.
UPDATE lessons SET level='A2_LEGACY',title='Archived — previous A2 Essentials',sort_order=999 WHERE id=11 AND level='A2';
UPDATE lessons SET level='A2_LEGACY',title='Archived — previous A2 Everyday',sort_order=1000 WHERE id=15 AND level='A2';
INSERT OR IGNORE INTO lessons(level,unit_number,title,description,sort_order) VALUES
('A2',1,'A2.1 Travel and arrangements','Билеты, поездки, расписание, встречи и планы.',1),
('A2',2,'A2.2 Daily routines','Распорядок дня, время и регулярные действия.',2),
('A2',3,'A2.3 Hobbies and activities','Увлечения, спорт и свободное время.',3),
('A2',4,'A2.4 People and descriptions','Внешность, характер и сравнение людей.',4),
('A2',5,'A2.5 School and learning','Учёба, школьные предметы и учебные места.',5),
('A2',6,'A2.6 Social life and events','Приглашения, гости, праздники и подарки.',6),
('A2',7,'A2.7 Shopping and services','Покупки, клиенты, цены и обслуживание.',7),
('A2',8,'A2.8 Technology and communication','Устройства, интернет, доступ и цифровые действия.',8);
UPDATE course_steps SET lesson_id=(SELECT id FROM lessons WHERE level='A2' AND unit_number=1) WHERE lesson_id=11;
UPDATE course_steps SET lesson_id=(SELECT id FROM lessons WHERE level='A2' AND unit_number=2) WHERE lesson_id=15;

-- B2: turn the old mixed vocabulary block into a six-unit advanced sequence.
UPDATE lessons SET level='B2_LEGACY',title='Archived — previous B2 Advanced',sort_order=999 WHERE id=13 AND level='B2';
INSERT OR IGNORE INTO lessons(level,unit_number,title,description,sort_order) VALUES
('B2',1,'B2.1 Finance and markets','Финансовая лексика, сделки и рыночные процессы.',1),
('B2',2,'B2.2 Governance and risk','Ответственность, соблюдение правил и управление рисками.',2),
('B2',3,'B2.3 Data and efficiency','Показатели, расхождения, расходы и эффективность.',3),
('B2',4,'B2.4 Strategy and outcomes','Стратегии, препятствия, стимулы и результаты.',4),
('B2',5,'B2.5 Evaluation and decisions','Аргументация, оценка доказательств и принятие решений.',5),
('B2',6,'B2.6 Operations and growth','Операционная работа, распределение ресурсов и развитие.',6);
UPDATE course_steps SET lesson_id=(SELECT id FROM lessons WHERE level='B2' AND unit_number=1) WHERE lesson_id=13;

-- English File Intermediate is a B1 resource. Bring its ten files into the B1 path after the core lesson.
UPDATE lessons
SET level='B1',unit_number=unit_number+1,sort_order=sort_order+1
WHERE level='Intermediate' AND unit_number BETWEEN 1 AND 10;
UPDATE lessons SET title='Communication and work',description='Основные темы самостоятельного общения, работы и повседневных задач.' WHERE id=12 AND level='B1';
UPDATE lessons SET title=CASE unit_number
  WHEN 2 THEN 'B1.2 Food, cooking and personality'
  WHEN 3 THEN 'B1.3 Money and strong adjectives'
  WHEN 4 THEN 'B1.4 Transport and dependent prepositions'
  WHEN 5 THEN 'B1.5 Phone language and adjective forms'
  WHEN 6 THEN 'B1.6 Sport and relationships'
  WHEN 7 THEN 'B1.7 Cinema and the body'
  WHEN 8 THEN 'B1.8 Education and houses'
  WHEN 9 THEN 'B1.9 Work, word building and shopping'
  WHEN 10 THEN 'B1.10 Electronic devices and word building'
  WHEN 11 THEN 'B1.11 Compound nouns for everyday life'
  ELSE title END
WHERE level='B1' AND unit_number BETWEEN 2 AND 11;
UPDATE course_steps
SET section_id=(SELECT id FROM course_sections WHERE cefr_level='B1'),
    sort_order=sort_order+6
WHERE section_id=(SELECT id FROM course_sections WHERE cefr_level='B1-B2');

-- Remove repeated B1 vocabulary from later units; the first occurrence remains the teaching unit.
DELETE FROM lesson_words
WHERE lesson_id IN (SELECT id FROM lessons WHERE level='B1' AND unit_number BETWEEN 2 AND 11)
  AND EXISTS (
    SELECT 1
    FROM lesson_words earlier
    JOIN lessons earlier_lesson ON earlier_lesson.id=earlier.lesson_id
    JOIN lessons current_lesson ON current_lesson.id=lesson_words.lesson_id
    WHERE earlier.vocabulary_id=lesson_words.vocabulary_id
      AND earlier_lesson.level='B1'
      AND earlier_lesson.unit_number BETWEEN 2 AND 11
      AND earlier_lesson.unit_number<current_lesson.unit_number
  );
-- Two words in the old Intermediate files already exist in B1 Core.
DELETE FROM lesson_words
WHERE lesson_id IN (SELECT id FROM lessons WHERE level='B1' AND unit_number BETWEEN 2 AND 11)
  AND vocabulary_id IN (SELECT id FROM vocabulary WHERE word IN ('reliable','improve') AND level='Intermediate');
-- Two B1 Core words were already taught in A2.
DELETE FROM lesson_words
WHERE lesson_id=(SELECT id FROM lessons WHERE level='B1' AND unit_number=1)
  AND vocabulary_id IN (SELECT id FROM vocabulary WHERE word IN ('available','schedule') AND level='B1');
UPDATE vocabulary
SET source='Повторение ранее изученной лексики; не новая единица'
WHERE (level='Intermediate' AND word IN ('reliable','improve'))
   OR (level='B1' AND word IN ('available','schedule'));

-- Promote the remaining 767 unique English File items to B1 and align their unit numbers.
UPDATE vocabulary
SET level='B1',
    unit_number=(SELECT MIN(l.unit_number)
      FROM lesson_words lw JOIN lessons l ON l.id=lw.lesson_id
      WHERE lw.vocabulary_id=vocabulary.id AND l.level='B1' AND l.unit_number BETWEEN 2 AND 11)
WHERE level='Intermediate'
  AND EXISTS (
    SELECT 1 FROM lesson_words lw JOIN lessons l ON l.id=lw.lesson_id
    WHERE lw.vocabulary_id=vocabulary.id AND l.level='B1' AND l.unit_number BETWEEN 2 AND 11
  );

-- A2 words are distributed once. Repeated A1/A2/B1 items stay in the database for review, not as new lesson words.
WITH mapping(word,unit_no,sort_order) AS (
  VALUES
  ('appointment',1,1),('convenient',1,2),('boarding pass',1,3),('departure',1,4),('arrival',1,5),('platform',1,6),('delay',1,7),('destination',1,8),('luggage',1,9),('sightseeing',1,10),('neighborhood',1,11),('increase',1,12),
  ('wake up',2,1),('get dressed',2,2),('have breakfast',2,3),('have lunch',2,4),('have dinner',2,5),('breakfast',2,6),('lunch',2,7),('dinner',2,8),('weekend',2,9),('early',2,10),('late',2,11),('busy',2,12),('tired',2,13),
  ('write',3,1),('draw',3,2),('sing',3,3),('dance',3,4),('swim',3,5),('run',3,6),('walk',3,7),('clean',3,8),('wash',3,9),('help',3,10),('visit',3,11),('team',3,12),('competition',3,13),('instrument',3,14),
  ('happy',4,1),('big',4,2),('small',4,3),('friendly',4,4),('careful',4,5),('healthy',4,6),('beautiful',4,7),('different',4,8),('appearance',4,9),('curly',4,10),('straight',4,11),('tall',4,12),('short',4,13),('young',4,14),('old',4,15),('personality',4,16),('clever',4,17),('polite',4,18),('lazy',4,19),('helpful',4,20),('serious',4,21),('funny',4,22),('shy',4,23),('noisy',4,24),('quiet',4,25),
  ('uniform',5,1),('timetable',5,2),('subject',5,3),('history',5,4),('geography',5,5),('science',5,6),('homework',5,7),('playground',5,8),('library',5,9),('canteen',5,10),
  ('celebration',6,1),('invitation',6,2),('guest',6,3),('present',6,4),
  ('customer',7,1),('expensive',7,2),('cheap',7,3),('comfortable',7,4),
  ('device',8,1),('password',8,2),('connection',8,3),('download',8,4)
)
INSERT OR IGNORE INTO lesson_words(lesson_id,vocabulary_id,sort_order)
SELECT lesson.id,vocabulary.id,mapping.sort_order
FROM mapping
JOIN lessons lesson ON lesson.level='A2' AND lesson.unit_number=mapping.unit_no
JOIN vocabulary ON vocabulary.word=mapping.word AND vocabulary.level='A2'
ORDER BY mapping.unit_no,mapping.sort_order;

WITH mapping(word,unit_no) AS (
  VALUES
  ('appointment',1),('convenient',1),('boarding pass',1),('departure',1),('arrival',1),('platform',1),('delay',1),('destination',1),('luggage',1),('sightseeing',1),('neighborhood',1),('increase',1),
  ('wake up',2),('get dressed',2),('have breakfast',2),('have lunch',2),('have dinner',2),('breakfast',2),('lunch',2),('dinner',2),('weekend',2),('early',2),('late',2),('busy',2),('tired',2),
  ('write',3),('draw',3),('sing',3),('dance',3),('swim',3),('run',3),('walk',3),('clean',3),('wash',3),('help',3),('visit',3),('team',3),('competition',3),('instrument',3),
  ('happy',4),('big',4),('small',4),('friendly',4),('careful',4),('healthy',4),('beautiful',4),('different',4),('appearance',4),('curly',4),('straight',4),('tall',4),('short',4),('young',4),('old',4),('personality',4),('clever',4),('polite',4),('lazy',4),('helpful',4),('serious',4),('funny',4),('shy',4),('noisy',4),('quiet',4),
  ('uniform',5),('timetable',5),('subject',5),('history',5),('geography',5),('science',5),('homework',5),('playground',5),('library',5),('canteen',5),
  ('celebration',6),('invitation',6),('guest',6),('present',6),
  ('customer',7),('expensive',7),('cheap',7),('comfortable',7),
  ('device',8),('password',8),('connection',8),('download',8)
)
UPDATE vocabulary
SET unit_number=(SELECT mapping.unit_no FROM mapping WHERE mapping.word=vocabulary.word)
WHERE level='A2' AND word IN (SELECT word FROM mapping);

UPDATE vocabulary
SET source='Повторение ранее изученной лексики; не новая единица'
WHERE level='A2' AND word IN ('always','cook','green','never','read','sometimes','usually','available','schedule');

-- B2 vocabulary: every item appears once in its advanced unit.
WITH mapping(word,unit_no,sort_order) AS (
  VALUES
  ('interest rate',1,1),('cashless',1,2),('acquisition',1,3),('benchmark',1,4),('transaction',1,5),('revenue',1,6),
  ('accountability',2,1),('compliance',2,2),('contingency',2,3),('liability',2,4),('stakeholder',2,5),
  ('discrepancy',3,1),('efficiency',3,2),('expenditure',3,3),('fluctuation',3,4),('infrastructure',3,5),
  ('feasible',4,1),('incentive',4,2),('mitigate',4,3),('obstacle',4,4),('outcome',4,5),('perspective',4,6),
  ('credible',5,1),('preliminary',5,2),('priority',5,3),('transparent',5,4),('viable',5,5),('sustainability',5,6),
  ('turnover',6,1),('outsource',6,2),('allocate',6,3),('implement',6,4)
)
INSERT OR IGNORE INTO lesson_words(lesson_id,vocabulary_id,sort_order)
SELECT lesson.id,vocabulary.id,mapping.sort_order
FROM mapping
JOIN lessons lesson ON lesson.level='B2' AND lesson.unit_number=mapping.unit_no
JOIN vocabulary ON vocabulary.word=mapping.word AND vocabulary.level='B2'
ORDER BY mapping.unit_no,mapping.sort_order;
WITH mapping(word,unit_no) AS (
  VALUES
  ('interest rate',1),('cashless',1),('acquisition',1),('benchmark',1),('transaction',1),('revenue',1),
  ('accountability',2),('compliance',2),('contingency',2),('liability',2),('stakeholder',2),
  ('discrepancy',3),('efficiency',3),('expenditure',3),('fluctuation',3),('infrastructure',3),
  ('feasible',4),('incentive',4),('mitigate',4),('obstacle',4),('outcome',4),('perspective',4),
  ('credible',5),('preliminary',5),('priority',5),('transparent',5),('viable',5),('sustainability',5),
  ('turnover',6),('outsource',6),('allocate',6),('implement',6)
)
UPDATE vocabulary
SET unit_number=(SELECT mapping.unit_no FROM mapping WHERE mapping.word=vocabulary.word)
WHERE level='B2' AND word IN (SELECT word FROM mapping);
UPDATE vocabulary SET source='Повторение ранее изученной лексики; не новая единица' WHERE level='B2' AND word='negotiate';

-- Add the missing sequential steps for the new A2 and B2 units.
WITH step_types(step_type,title,step_order) AS (
  VALUES ('core','Основной урок',1),('review','Персональная практика',2),('listening','Аудирование',3),
         ('dialogue','Диалог',4),('test','Проверка блока',5),('legendary','Дополнительная практика',6)
)
INSERT INTO course_steps(section_id,lesson_id,step_type,title,sort_order,unlock_rule)
SELECT section.id,lesson.id,step_types.step_type,step_types.title,
       (lesson.unit_number-1)*6+step_types.step_order,'sequential'
FROM lessons lesson
JOIN course_sections section ON section.cefr_level='A2'
CROSS JOIN step_types
WHERE lesson.level='A2' AND lesson.unit_number BETWEEN 3 AND 8
  AND NOT EXISTS (SELECT 1 FROM course_steps existing WHERE existing.lesson_id=lesson.id AND existing.step_type=step_types.step_type);
WITH step_types(step_type,title,step_order) AS (
  VALUES ('core','Основной урок',1),('review','Персональная практика',2),('listening','Аудирование',3),
         ('dialogue','Диалог',4),('test','Проверка блока',5),('legendary','Дополнительная практика',6)
)
INSERT INTO course_steps(section_id,lesson_id,step_type,title,sort_order,unlock_rule)
SELECT section.id,lesson.id,step_types.step_type,step_types.title,
       (lesson.unit_number-1)*6+step_types.step_order,'sequential'
FROM lessons lesson
JOIN course_sections section ON section.cefr_level='B2'
CROSS JOIN step_types
WHERE lesson.level='B2' AND lesson.unit_number BETWEEN 2 AND 6
  AND NOT EXISTS (SELECT 1 FROM course_steps existing WHERE existing.lesson_id=lesson.id AND existing.step_type=step_types.step_type);

-- The old combined B1-B2 section is now empty; English File files are part of B1.
UPDATE course_sections
SET title='Archived — English File content moved into B1',
    cefr_level='ARCHIVE',
    sort_order=999
WHERE id=1;

-- Grammar is shown inside the corresponding lesson, not in a global grammar catalogue.
WITH links(level,unit_no,grammar_topic_id,sort_order,note) AS (
  VALUES
  ('A2',1,16,1,'Будущие планы и договорённости в поездках.'),('A2',1,7,2,'Предлоги направления и времени в маршрутах.'),('A2',1,47,3,'Объектные местоимения в просьбах и диалогах.'),
  ('A2',2,41,1,'Present Simple для распорядка дня.'),('A2',2,42,2,'Do / does в вопросах и отрицаниях.'),('A2',2,43,3,'Наречия частотности в описании привычек.'),
  ('A2',3,36,1,'Can / can’t для умений и возможностей.'),('A2',3,9,2,'Глаголы после like, enjoy, want и would like.'),('A2',3,29,3,'Фразовые глаголы в контексте увлечений.'),
  ('A2',4,48,1,'Сравнительная и превосходная степени.'),('A2',4,2,2,'Прилагательные для описания людей и вещей.'),
  ('A2',5,1,1,'Артикли с предметами и школьными понятиями.'),('A2',5,24,2,'Множественное число существительных.'),('A2',5,46,3,'Инструкции и просьбы в классе.'),
  ('A2',6,44,1,'Was / were для описания прошлого события.'),('A2',6,45,2,'Past Simple в рассказе о празднике.'),('A2',6,6,3,'Связки для последовательности событий.'),
  ('A2',7,25,1,'Исчисляемые и неисчисляемые товары.'),('A2',7,26,2,'Some / any / much / many в покупках.'),('A2',7,48,3,'Сравнение цен и качества.'),
  ('A2',8,16,1,'Будущие планы и договорённости.'),('A2',8,37,2,'Present Continuous для текущих действий и ближайших планов.'),('A2',8,47,3,'Объектные местоимения в цифровом общении.'),
  ('B1',1,14,1,'Present Perfect и Past Simple: опыт и конкретное прошлое.'),('B1',1,15,2,'Времена для рассказа о прошлом.'),('B1',1,17,3,'Модальные глаголы для обязанностей и советов.'),('B1',1,19,4,'Relative clauses для уточнения информации.'),('B1',1,20,5,'Пассивный залог в практических ситуациях.'),('B1',1,21,6,'Условные предложения в реальных и гипотетических ситуациях.'),
  ('B1',2,1,1,'Артикли в разговорах о еде.'),('B1',2,2,2,'Прилагательные и усилители.'),('B1',2,14,3,'Present Perfect в разговоре о привычках и опыте.'),('B1',2,27,4,'Порядок прилагательных.'),
  ('B1',3,27,1,'Сильные прилагательные и их порядок.'),('B1',3,17,2,'Модальные глаголы для рекомендаций и обязательств.'),('B1',3,48,3,'Сравнение цен и вариантов.'),
  ('B1',4,7,1,'Зависимые предлоги и направления.'),('B1',4,16,2,'Формы будущего в поездках.'),('B1',4,14,3,'Present Perfect для опыта путешествий.'),
  ('B1',5,13,1,'Косвенная речь и передача сообщений.'),('B1',5,15,2,'Времена повествования.'),
  ('B1',6,19,1,'Relative clauses в разговорах об отношениях.'),('B1',6,17,2,'Модальные глаголы для советов и правил.'),('B1',6,30,3,'Разделительные вопросы в разговоре.'),
  ('B1',7,20,1,'Пассивный залог в новостях и описаниях.'),('B1',7,15,2,'Повествовательные времена в рассказе о фильме.'),
  ('B1',8,21,1,'Условные предложения в учебных и бытовых ситуациях.'),('B1',8,23,2,'Артикли в более сложных контекстах.'),('B1',8,19,3,'Relative clauses для описания мест и людей.'),
  ('B1',9,28,1,'Глаголы с инфинитивом и герундием.'),('B1',9,31,2,'Словообразование: приставки и суффиксы.'),('B1',9,29,3,'Фразовые глаголы в рабочей и торговой лексике.'),
  ('B1',10,29,1,'Фразовые глаголы и контекст.'),('B1',10,31,2,'Словообразование.'),('B1',10,32,3,'Устойчивые сочетания с предлогами.'),
  ('B1',11,31,1,'Сложные слова и словообразование.'),('B1',11,32,2,'Устойчивые сочетания.'),('B1',11,8,3,'Глаголы и устойчивые глагольные конструкции.'),
  ('B2',1,18,1,'Модальные глаголы для выводов и вероятности.'),('B2',1,20,2,'Пассивный залог в финансовых и деловых текстах.'),('B2',1,23,3,'Артикли в абстрактных и институциональных контекстах.'),
  ('B2',2,21,1,'Условные предложения 0–3 типов.'),('B2',2,22,2,'Wish / If only для желаний и сожалений.'),('B2',2,13,3,'Косвенная речь и согласование времён.'),
  ('B2',3,15,1,'Времена повествования.'),('B2',3,13,2,'Передача данных и чужих утверждений.'),('B2',3,18,3,'Модальные выводы по фактам.'),
  ('B2',4,19,1,'Сложные определительные придаточные.'),('B2',4,20,2,'Пассивный залог в описании процессов.'),('B2',4,31,3,'Словообразование для точного выражения стратегии.'),
  ('B2',5,23,1,'Сложные случаи употребления артиклей.'),('B2',5,32,2,'Устойчивые сочетания с предлогами.'),('B2',5,27,3,'Порядок прилагательных и оттенки значения.'),
  ('B2',6,28,1,'Выбор инфинитива и герундия.'),('B2',6,29,2,'Фразовые глаголы в рабочем контексте.'),('B2',6,31,3,'Словообразование.'),('B2',6,32,4,'Коллокации и устойчивые сочетания.')
)
INSERT OR IGNORE INTO lesson_grammar_topics(lesson_id,grammar_topic_id,sort_order,teaching_note)
SELECT lesson.id,links.grammar_topic_id,links.sort_order,links.note
FROM links JOIN lessons lesson ON lesson.level=links.level AND lesson.unit_number=links.unit_no;
