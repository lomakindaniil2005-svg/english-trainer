-- A1 course v2: a coherent beginner sequence with grammar embedded in lessons.
-- Existing legacy lesson and learner progress are retained; only its course-path links are moved.

CREATE TABLE IF NOT EXISTS lesson_grammar_topics (
  lesson_id INTEGER NOT NULL,
  grammar_topic_id INTEGER NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  teaching_note TEXT,
  PRIMARY KEY (lesson_id, grammar_topic_id),
  FOREIGN KEY (lesson_id) REFERENCES lessons(id) ON DELETE CASCADE,
  FOREIGN KEY (grammar_topic_id) REFERENCES grammar_topics(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_lesson_grammar_topics_lesson
  ON lesson_grammar_topics(lesson_id, sort_order);

UPDATE lessons
SET level='A1_LEGACY', title='Archived — previous A1 Starter', sort_order=999
WHERE id=14 AND level='A1';

INSERT OR IGNORE INTO lessons(level,unit_number,title,description,sort_order) VALUES
('A1',1,'1A.1 First contact','Поздороваться, попрощаться и начать короткий обмен репликами.',1),
('A1',2,'1A.2 Be polite','Вежливые формулы: просьба, благодарность, извинение.',2),
('A1',3,'1A.3 What’s your name?','Спросить имя и представиться готовыми фразами.',3),
('A1',4,'1A.4 I’m… / You’re…','Представиться, назвать роль и описать собеседника с помощью to be.',4),
('A1',5,'1A.5 First conversation','Поддержать первое короткое знакомство.',5),
('A1',6,'Numbers and spelling','Числа, простые номера, возраст и написание данных.',6),
('A1',7,'Countries and languages','Страны, национальности и языки.',7),
('A1',8,'Jobs and introductions','Профессии и простое описание своей работы.',8),
('A1',9,'Family and people','Члены семьи и близкие люди.',9),
('A1',10,'School and classroom','Школа, класс и предметы вокруг.',10),
('A1',11,'Colours and descriptions','Цвета и простые описания предметов.',11),
('A1',12,'Home and rooms','Дом, комнаты, мебель и расположение предметов.',12),
('A1',13,'Animals and actions','Животные, игрушки и простые действия.',13),
('A1',14,'Food and drinks','Еда, напитки и простые просьбы за столом.',14),
('A1',15,'Body and clothes','Части тела, одежда и описание внешнего вида.',15),
('A1',16,'Weather, seasons and dates','Погода, времена года, дни недели и месяцы.',16),
('A1',17,'Daily routines','Повседневные действия, привычки и простые вопросы.',17);

UPDATE course_steps
SET lesson_id=(SELECT id FROM lessons WHERE level='A1' AND unit_number=1)
WHERE lesson_id=14;

WITH step_types(step_type,title,step_order) AS (
  VALUES
    ('core','Основной урок',1),
    ('review','Персональная практика',2),
    ('listening','Аудирование',3),
    ('dialogue','Диалог',4),
    ('test','Проверка блока',5),
    ('legendary','Дополнительная практика',6)
)
INSERT INTO course_steps(section_id,lesson_id,step_type,title,sort_order,unlock_rule)
SELECT section.id, lesson.id, step_types.step_type, step_types.title,
       (lesson.unit_number-1)*6+step_types.step_order, 'sequential'
FROM lessons lesson
JOIN course_sections section ON section.cefr_level='A1'
CROSS JOIN step_types
WHERE lesson.level='A1' AND lesson.unit_number BETWEEN 2 AND 17
  AND NOT EXISTS (
    SELECT 1 FROM course_steps existing
    WHERE existing.lesson_id=lesson.id AND existing.step_type=step_types.step_type
  );

-- Author-created conversational formulae; function words are taught inside these phrases.
INSERT OR IGNORE INTO vocabulary
  (word,translation,part_of_speech,example_sentence,example_translation,level,unit_number,source)
VALUES
('Good morning','Доброе утро','phrase','Good morning, Anna!','Доброе утро, Анна!','A1',1,'Авторская формула общения; тема и порядок авторские'),
('Good afternoon','Добрый день','phrase','Good afternoon, Mr Brown.','Добрый день, мистер Браун.','A1',1,'Авторская формула общения; тема и порядок авторские'),
('Good evening','Добрый вечер','phrase','Good evening, everyone.','Добрый вечер всем.','A1',1,'Авторская формула общения; тема и порядок авторские'),
('Good night','Спокойной ночи','phrase','Good night! See you tomorrow.','Спокойной ночи! До завтра.','A1',1,'Авторская формула общения; тема и порядок авторские'),
('See you','До встречи','phrase','See you later!','До встречи!','A1',1,'Авторская формула общения; тема и порядок авторские'),
('Please','Пожалуйста (просьба)','phrase','One coffee, please.','Один кофе, пожалуйста.','A1',2,'Формула общения; слово A1 по Oxford 3000 (PDF стр. 3); тема и порядок авторские'),
('Thank you','Спасибо','phrase','Thank you for your help.','Спасибо за помощь.','A1',2,'Авторская формула общения; тема и порядок авторские'),
('Thanks','Спасибо','phrase','Thanks for the message.','Спасибо за сообщение.','A1',2,'Авторская формула общения; тема и порядок авторские'),
('You’re welcome','Пожалуйста (в ответ на благодарность)','phrase','You’re welcome!','Пожалуйста!','A1',2,'Авторская формула общения; тема и порядок авторские'),
('Excuse me','Извините / простите','phrase','Excuse me, where is the station?','Извините, где станция?','A1',2,'Авторская формула общения; тема и порядок авторские'),
('I’m sorry','Извините / мне жаль','phrase','I’m sorry I’m late.','Извините, что я опоздал.','A1',2,'Авторская формула общения; тема и порядок авторские'),
('What’s your name?','Как тебя зовут?','phrase','Hello! What’s your name?','Привет! Как тебя зовут?','A1',3,'Авторская формула общения; тема и порядок авторские'),
('My name is…','Меня зовут…','phrase','My name is Daniel.','Меня зовут Даниил.','A1',3,'Авторская формула общения; тема и порядок авторские'),
('I’m…','Я…','phrase','I’m a student.','Я студент.','A1',4,'Авторская грамматическая формула; тема и порядок авторские'),
('You’re…','Ты… / Вы…','phrase','You’re my friend.','Ты мой друг.','A1',4,'Авторская грамматическая формула; тема и порядок авторские'),
('I’m a student','Я студент','phrase','I’m a student.','Я студент.','A1',4,'Авторская формула общения; тема и порядок авторские'),
('You’re my friend','Ты мой друг','phrase','You’re my friend.','Ты мой друг.','A1',4,'Авторская формула общения; тема и порядок авторские'),
('Nice to meet you','Приятно познакомиться','phrase','Nice to meet you, Alex.','Приятно познакомиться, Алекс.','A1',5,'Авторская формула общения; тема и порядок авторские'),
('How are you?','Как дела?','phrase','Hi! How are you?','Привет! Как дела?','A1',5,'Авторская формула общения; тема и порядок авторские'),
('I’m fine, thank you','У меня всё хорошо, спасибо','phrase','I’m fine, thank you. And you?','У меня всё хорошо, спасибо. А у тебя?','A1',5,'Авторская формула общения; тема и порядок авторские'),
('Where are you from?','Откуда ты?','phrase','Where are you from?','Откуда ты?','A1',5,'Авторская формула общения; тема и порядок авторские'),
('I’m from…','Я из…','phrase','I’m from the Netherlands.','Я из Нидерландов.','A1',5,'Авторская формула общения; тема и порядок авторские');

-- A1 extensions: numbers, countries, jobs, colours and everyday verbs.
INSERT OR IGNORE INTO vocabulary
  (word,translation,part_of_speech,example_sentence,example_translation,level,unit_number,source)
VALUES
('zero','ноль','number','I have zero questions.','У меня нет вопросов.','A1',6,'Тематическое расширение A1; тема и порядок авторские'),
('one','один','number','I have one sister.','У меня одна сестра.','A1',6,'Слово A1 по Oxford 3000 (PDF стр. 1); тема и порядок авторские'),
('two','два','number','I have two brothers.','У меня два брата.','A1',6,'Слово A1 по Oxford 3000 (PDF стр. 4); тема и порядок авторские'),
('three','три','number','Three books are on the desk.','Три книги лежат на парте.','A1',6,'Слово A1 по Oxford 3000 (PDF стр. 3); тема и порядок авторские'),
('four','четыре','number','There are four chairs.','Здесь четыре стула.','A1',6,'Слово A1 по Oxford 3000 (PDF стр. 2); тема и порядок авторские'),
('five','пять','number','I get up at five.','Я встаю в пять.','A1',6,'Слово A1 по Oxford 3000 (PDF стр. 2); тема и порядок авторские'),
('six','шесть','number','Six pupils are in the classroom.','В классе шесть учеников.','A1',6,'Слово A1 по Oxford 3000 (PDF стр. 3); тема и порядок авторские'),
('seven','семь','number','It is seven o’clock.','Сейчас семь часов.','A1',6,'Слово A1 по Oxford 3000 (PDF стр. 3); тема и порядок авторские'),
('eight','восемь','number','The lesson starts at eight.','Урок начинается в восемь.','A1',6,'Слово A1 по Oxford 3000 (PDF стр. 1); тема и порядок авторские'),
('nine','девять','number','The bus comes at nine.','Автобус приходит в девять.','A1',6,'Слово A1 по Oxford 3000 (PDF стр. 2); тема и порядок авторские'),
('ten','десять','number','I have ten fingers.','У меня десять пальцев.','A1',6,'Слово A1 по Oxford 3000 (PDF стр. 2); тема и порядок авторские'),
('eleven','одиннадцать','number','It is eleven o’clock.','Сейчас одиннадцать часов.','A1',6,'Слово A1 по Oxford 3000 (PDF стр. 1); тема и порядок авторские'),
('twelve','двенадцать','number','There are twelve months in a year.','В году двенадцать месяцев.','A1',6,'Слово A1 по Oxford 3000 (PDF стр. 4); тема и порядок авторские'),
('thirteen','тринадцать','number','She is thirteen years old.','Ей тринадцать лет.','A1',6,'Слово A1 по Oxford 3000 (PDF стр. 3); тема и порядок авторские'),
('fourteen','четырнадцать','number','The class has fourteen pupils.','В классе четырнадцать учеников.','A1',6,'Слово A1 по Oxford 3000 (PDF стр. 2); тема и порядок авторские'),
('fifteen','пятнадцать','number','The lesson is fifteen minutes long.','Урок длится пятнадцать минут.','A1',6,'Слово A1 по Oxford 3000 (PDF стр. 2); тема и порядок авторские'),
('sixteen','шестнадцать','number','He is sixteen years old.','Ему шестнадцать лет.','A1',6,'Слово A1 по Oxford 3000 (PDF стр. 3); тема и порядок авторские'),
('seventeen','семнадцать','number','The room number is seventeen.','Номер комнаты — семнадцать.','A1',6,'Слово A1 по Oxford 3000 (PDF стр. 3); тема и порядок авторские'),
('eighteen','восемнадцать','number','She is eighteen years old.','Ей восемнадцать лет.','A1',6,'Слово A1 по Oxford 3000 (PDF стр. 1); тема и порядок авторские'),
('nineteen','девятнадцать','number','The bus leaves at nineteen hundred.','Автобус отправляется в девятнадцать ноль-ноль.','A1',6,'Слово A1 по Oxford 3000 (PDF стр. 2); тема и порядок авторские'),
('twenty','двадцать','number','There are twenty students.','Здесь двадцать студентов.','A1',6,'Слово A1 по Oxford 3000 (PDF стр. 4); тема и порядок авторские'),
('thirty','тридцать','number','My father is thirty years old.','Моему отцу тридцать лет.','A1',6,'Слово A1 по Oxford 3000 (PDF стр. 3); тема и порядок авторские'),
('forty','сорок','number','The room has forty chairs.','В комнате сорок стульев.','A1',6,'Слово A1 по Oxford 3000 (PDF стр. 2); тема и порядок авторские'),
('fifty','пятьдесят','number','The book costs fifty euros.','Книга стоит пятьдесят евро.','A1',6,'Слово A1 по Oxford 3000 (PDF стр. 2); тема и порядок авторские'),
('sixty','шестьдесят','number','My grandfather is sixty.','Моему дедушке шестьдесят.','A1',6,'Слово A1 по Oxford 3000 (PDF стр. 3); тема и порядок авторские'),
('seventy','семьдесят','number','The number is seventy.','Это число семьдесят.','A1',6,'Слово A1 по Oxford 3000 (PDF стр. 3); тема и порядок авторские'),
('eighty','восемьдесят','number','The bus is number eighty.','Это автобус номер восемьдесят.','A1',6,'Слово A1 по Oxford 3000 (PDF стр. 1); тема и порядок авторские'),
('ninety','девяносто','number','The room number is ninety.','Номер комнаты — девяносто.','A1',6,'Слово A1 по Oxford 3000 (PDF стр. 2); тема и порядок авторские'),
('hundred','сто','number','One hundred people are here.','Здесь сто человек.','A1',6,'Слово A1 по Oxford 3000 (PDF стр. 2); тема и порядок авторские'),
('thousand','тысяча','number','The town has one thousand people.','В городе тысяча жителей.','A1',6,'Слово A1 по Oxford 3000 (PDF стр. 3); тема и порядок авторские'),
('country','страна','noun','What country are you from?','Из какой ты страны?','A1',7,'Слово A1 по Oxford 3000 (PDF стр. 1); тема и порядок авторские'),
('city','город','noun','I live in a small city.','Я живу в небольшом городе.','A1',7,'Слово A1 по Oxford 3000 (PDF стр. 1); тема и порядок авторские'),
('language','язык','noun','English is a useful language.','Английский — полезный язык.','A1',7,'Слово A1 по Oxford 3000 (PDF стр. 2); тема и порядок авторские'),
('Dutch','нидерландский; нидерландец','adjective/noun','I’m Dutch.','Я нидерландец.','A1',7,'Тематическое расширение A1; тема и порядок авторские'),
('British','британский; британец','adjective/noun','She is British.','Она британка.','A1',7,'Тематическое расширение A1; тема и порядок авторские'),
('American','американский; американец','adjective/noun','He is American.','Он американец.','A1',7,'Тематическое расширение A1; тема и порядок авторские'),
('German','немецкий; немец','adjective/noun','They are German.','Они немцы.','A1',7,'Тематическое расширение A1; тема и порядок авторские'),
('French','французский; француз','adjective/noun','I speak French.','Я говорю по-французски.','A1',7,'Тематическое расширение A1; тема и порядок авторские'),
('Spanish','испанский; испанец','adjective/noun','She speaks Spanish.','Она говорит по-испански.','A1',7,'Тематическое расширение A1; тема и порядок авторские'),
('Italian','итальянский; итальянец','adjective/noun','He is Italian.','Он итальянец.','A1',7,'Тематическое расширение A1; тема и порядок авторские'),
('Polish','польский; поляк','adjective/noun','My friend is Polish.','Мой друг — поляк.','A1',7,'Тематическое расширение A1; тема и порядок авторские'),
('Russian','русский; россиянин','adjective/noun','I speak Russian.','Я говорю по-русски.','A1',7,'Тематическое расширение A1; тема и порядок авторские'),
('doctor','врач','noun','My aunt is a doctor.','Моя тётя — врач.','A1',8,'Слово A1 по Oxford 3000 (PDF стр. 1); тема и порядок авторские'),
('student','студент','noun','I’m a student.','Я студент.','A1',8,'Слово A1 по Oxford 3000 (PDF стр. 3); тема и порядок авторские'),
('nurse','медсестра; медбрат','noun','The nurse is very kind.','Медсестра очень добрая.','A1',8,'Слово A1 по Oxford 3000 (PDF стр. 3); тема и порядок авторские'),
('driver','водитель','noun','My brother is a driver.','Мой брат — водитель.','A1',8,'Слово A1 по Oxford 3000 (PDF стр. 1); тема и порядок авторские'),
('cook','повар; готовить','noun/verb','The cook is in the kitchen.','Повар на кухне.','A1',8,'Слово A1 по Oxford 3000 (PDF стр. 1); тема и порядок авторские'),
('waiter','официант','noun','The waiter brings water.','Официант приносит воду.','A1',8,'Слово A1 по Oxford 3000 (PDF стр. 4); тема и порядок авторские'),
('manager','менеджер; управляющий','noun','The manager is at work.','Менеджер на работе.','A1',8,'Тематическое расширение A1; тема и порядок авторские'),
('engineer','инженер','noun','My father is an engineer.','Мой отец — инженер.','A1',8,'Тематическое расширение A1; тема и порядок авторские'),
('police officer','полицейский','noun','The police officer is here.','Полицейский здесь.','A1',8,'Тематическое расширение A1; тема и порядок авторские'),
('parents','родители','noun','My parents live in a small house.','Мои родители живут в небольшом доме.','A1',9,'Тематическое расширение A1; тема и порядок авторские'),
('son','сын','noun','Their son is five.','Их сыну пять лет.','A1',9,'Тематическое расширение A1; тема и порядок авторские'),
('daughter','дочь','noun','Her daughter is at school.','Её дочь в школе.','A1',9,'Тематическое расширение A1; тема и порядок авторские'),
('husband','муж','noun','Her husband is a teacher.','Её муж — учитель.','A1',9,'Тематическое расширение A1; тема и порядок авторские'),
('wife','жена','noun','His wife is a doctor.','Его жена — врач.','A1',9,'Тематическое расширение A1; тема и порядок авторские'),
('green','зелёный','adjective','The garden is green.','Сад зелёный.','A1',11,'Слово A1 по Oxford 3000 (PDF стр. 2); тема и порядок авторские'),
('yellow','жёлтый','adjective','The banana is yellow.','Банан жёлтый.','A1',11,'Слово A1 по Oxford 3000 (PDF стр. 4); тема и порядок авторские'),
('black','чёрный','adjective','My bag is black.','Моя сумка чёрная.','A1',11,'Слово A1 по Oxford 3000 (PDF стр. 1); тема и порядок авторские'),
('white','белый','adjective','The shirt is white.','Рубашка белая.','A1',11,'Слово A1 по Oxford 3000 (PDF стр. 4); тема и порядок авторские'),
('brown','коричневый','adjective','The table is brown.','Стол коричневый.','A1',11,'Слово A1 по Oxford 3000 (PDF стр. 1); тема и порядок авторские'),
('pink','розовый','adjective','Her skirt is pink.','Её юбка розовая.','A1',11,'Слово A1 по Oxford 3000 (PDF стр. 3); тема и порядок авторские'),
('grey','серый','adjective','The cat is grey.','Кошка серая.','A1',11,'Слово A1 по Oxford 3000 (PDF стр. 2); тема и порядок авторские'),
('purple','фиолетовый','adjective','The bag is purple.','Сумка фиолетовая.','A1',11,'Слово A1 по Oxford 3000 (PDF стр. 3); тема и порядок авторские'),
('Monday','понедельник','noun','I work on Monday.','Я работаю в понедельник.','A1',16,'Слово A1 по Oxford 3000 (PDF стр. 2); тема и порядок авторские'),
('Tuesday','вторник','noun','We study English on Tuesday.','Мы учим английский во вторник.','A1',16,'Слово A1 по Oxford 3000 (PDF стр. 4); тема и порядок авторские'),
('Wednesday','среда','noun','The lesson is on Wednesday.','Урок в среду.','A1',16,'Слово A1 по Oxford 3000 (PDF стр. 4); тема и порядок авторские'),
('Thursday','четверг','noun','I have a class on Thursday.','У меня занятие в четверг.','A1',16,'Слово A1 по Oxford 3000 (PDF стр. 4); тема и порядок авторские'),
('Friday','пятница','noun','We meet on Friday.','Мы встречаемся в пятницу.','A1',16,'Слово A1 по Oxford 3000 (PDF стр. 2); тема и порядок авторские'),
('Saturday','суббота','noun','I rest on Saturday.','Я отдыхаю в субботу.','A1',16,'Слово A1 по Oxford 3000 (PDF стр. 3); тема и порядок авторские'),
('Sunday','воскресенье','noun','Sunday is my favourite day.','Воскресенье — мой любимый день.','A1',16,'Слово A1 по Oxford 3000 (PDF стр. 3); тема и порядок авторские'),
('January','январь','noun','My birthday is in January.','Мой день рождения в январе.','A1',16,'Слово A1 по Oxford 3000 (PDF стр. 2); тема и порядок авторские'),
('February','февраль','noun','February is a short month.','Февраль — короткий месяц.','A1',16,'Слово A1 по Oxford 3000 (PDF стр. 1); тема и порядок авторские'),
('March','март','noun','Spring starts in March.','Весна начинается в марте.','A1',16,'Слово A1 по Oxford 3000 (PDF стр. 3); тема и порядок авторские'),
('April','апрель','noun','My course starts in April.','Мой курс начинается в апреле.','A1',16,'Слово A1 по Oxford 3000 (PDF стр. 1); тема и порядок авторские'),
('May','май','noun','It is warm in May.','В мае тепло.','A1',16,'Слово A1 по Oxford 3000 (PDF стр. 2); тема и порядок авторские'),
('June','июнь','noun','Summer starts in June.','Лето начинается в июне.','A1',16,'Слово A1 по Oxford 3000 (PDF стр. 2); тема и порядок авторские'),
('July','июль','noun','July is often hot.','В июле часто жарко.','A1',16,'Слово A1 по Oxford 3000 (PDF стр. 2); тема и порядок авторские'),
('August','август','noun','We have a holiday in August.','В августе у нас отпуск.','A1',16,'Слово A1 по Oxford 3000 (PDF стр. 1); тема и порядок авторские'),
('September','сентябрь','noun','School starts in September.','Школа начинается в сентябре.','A1',16,'Слово A1 по Oxford 3000 (PDF стр. 3); тема и порядок авторские'),
('October','октябрь','noun','My birthday is in October.','Мой день рождения в октябре.','A1',16,'Слово A1 по Oxford 3000 (PDF стр. 3); тема и порядок авторские'),
('November','ноябрь','noun','It is cold in November.','В ноябре холодно.','A1',16,'Слово A1 по Oxford 3000 (PDF стр. 3); тема и порядок авторские'),
('December','декабрь','noun','December is the last month.','Декабрь — последний месяц.','A1',16,'Слово A1 по Oxford 3000 (PDF стр. 1); тема и порядок авторские'),
('go','ходить; идти','verb','I go to work every day.','Я хожу на работу каждый день.','A1',17,'Слово A1 по Oxford 3000 (PDF стр. 1); тема и порядок авторские'),
('work','работать; работа','verb/noun','I work in a school.','Я работаю в школе.','A1',17,'Слово A1 по Oxford 3000 (PDF стр. 2); тема и порядок авторские'),
('live','жить','verb','I live in a city.','Я живу в городе.','A1',17,'Слово A1 по Oxford 3000 (PDF стр. 2); тема и порядок авторские'),
('eat','есть','verb','I eat breakfast at eight.','Я завтракаю в восемь.','A1',17,'Слово A1 по Oxford 3000 (PDF стр. 1); тема и порядок авторские'),
('drink','пить','verb','I drink water every day.','Я пью воду каждый день.','A1',17,'Слово A1 по Oxford 3000 (PDF стр. 1); тема и порядок авторские'),
('read','читать','verb','I read a book every evening.','Я читаю книгу каждый вечер.','A1',17,'Слово A1 по Oxford 3000 (PDF стр. 1); тема и порядок авторские'),
('play','играть','verb','I play football after school.','Я играю в футбол после школы.','A1',17,'Слово A1 по Oxford 3000 (PDF стр. 3); тема и порядок авторские'),
('sleep','спать','verb','I sleep eight hours.','Я сплю восемь часов.','A1',17,'Слово A1 по Oxford 3000 (PDF стр. 3); тема и порядок авторские'),
('get up','вставать','verb','I get up at seven.','Я встаю в семь.','A1',17,'Тематическое расширение A1; тема и порядок авторские'),
('start','начинать','verb','The lesson starts at nine.','Урок начинается в девять.','A1',17,'Слово A1 по Oxford 3000 (PDF стр. 3); тема и порядок авторские'),
('finish','заканчивать','verb','I finish work at five.','Я заканчиваю работу в пять.','A1',17,'Слово A1 по Oxford 3000 (PDF стр. 2); тема и порядок авторские'),
('always','всегда','adverb','I always drink water.','Я всегда пью воду.','A1',17,'Слово A1 по Oxford 3000 (PDF стр. 1); тема и порядок авторские'),
('usually','обычно','adverb','I usually walk to school.','Я обычно хожу в школу пешком.','A1',17,'Слово A1 по Oxford 3000 (PDF стр. 4); тема и порядок авторские'),
('often','часто','adverb','We often play together.','Мы часто играем вместе.','A1',17,'Слово A1 по Oxford 3000 (PDF стр. 3); тема и порядок авторские'),
('sometimes','иногда','adverb','I sometimes read at night.','Я иногда читаю ночью.','A1',17,'Слово A1 по Oxford 3000 (PDF стр. 3); тема и порядок авторские'),
('never','никогда','adverb','I never drink coffee at night.','Я никогда не пью кофе ночью.','A1',17,'Слово A1 по Oxford 3000 (PDF стр. 2); тема и порядок авторские'),
('every day','каждый день','phrase','I study English every day.','Я учу английский каждый день.','A1',17,'Авторская формула; тема и порядок авторские');

-- Reassign every existing A1 item exactly once; add the new phrase/word cards.
WITH mapping(word,unit_no,sort_order) AS (
  VALUES
  ('hello',1,1),('goodbye',1,2),('Good morning',1,3),('Good afternoon',1,4),('Good evening',1,5),('Good night',1,6),('See you',1,7),
  ('Please',2,1),('Thank you',2,2),('Thanks',2,3),('You’re welcome',2,4),('Excuse me',2,5),('I’m sorry',2,6),
  ('name',3,1),('What’s your name?',3,2),('My name is…',3,3),
  ('I’m…',4,1),('You’re…',4,2),('I’m a student',4,3),('You’re my friend',4,4),
  ('friend',5,1),('Nice to meet you',5,2),('How are you?',5,3),('I’m fine, thank you',5,4),('Where are you from?',5,5),('I’m from…',5,6),
  ('number',6,1),('zero',6,2),('one',6,3),('two',6,4),('three',6,5),('four',6,6),('five',6,7),('six',6,8),('seven',6,9),('eight',6,10),('nine',6,11),('ten',6,12),('eleven',6,13),('twelve',6,14),('thirteen',6,15),('fourteen',6,16),('fifteen',6,17),('sixteen',6,18),('seventeen',6,19),('eighteen',6,20),('nineteen',6,21),('twenty',6,22),('thirty',6,23),('forty',6,24),('fifty',6,25),('sixty',6,26),('seventy',6,27),('eighty',6,28),('ninety',6,29),('hundred',6,30),('thousand',6,31),
  ('country',7,1),('city',7,2),('language',7,3),('Dutch',7,4),('British',7,5),('American',7,6),('German',7,7),('French',7,8),('Spanish',7,9),('Italian',7,10),('Polish',7,11),('Russian',7,12),
  ('doctor',8,1),('student',8,2),('teacher',8,3),('nurse',8,4),('driver',8,5),('cook',8,6),('waiter',8,7),('manager',8,8),('engineer',8,9),('police officer',8,10),
  ('family',9,1),('mother',9,2),('father',9,3),('sister',9,4),('brother',9,5),('grandmother',9,6),('grandfather',9,7),('parents',9,8),('son',9,9),('daughter',9,10),('husband',9,11),('wife',9,12),
  ('school',10,1),('pupil',10,2),('classroom',10,3),('desk',10,4),('chair',10,5),('book',10,6),('pen',10,7),('pencil',10,8),('bag',10,9),('ruler',10,10),('eraser',10,11),
  ('colour',11,1),('red',11,2),('blue',11,3),('green',11,4),('yellow',11,5),('black',11,6),('white',11,7),('brown',11,8),('pink',11,9),('grey',11,10),('purple',11,11),('favourite',11,12),
  ('house',12,1),('room',12,2),('kitchen',12,3),('bedroom',12,4),('bathroom',12,5),('garden',12,6),('table',12,7),('bed',12,8),('sofa',12,9),('lamp',12,10),('door',12,11),('window',12,12),('tree house',12,13),('upstairs',12,14),('downstairs',12,15),
  ('toy',13,1),('ball',13,2),('doll',13,3),('teddy bear',13,4),('dog',13,5),('cat',13,6),('bird',13,7),('fish',13,8),('horse',13,9),('rabbit',13,10),('elephant',13,11),('circus',13,12),('clown',13,13),('magician',13,14),('jump',13,15),
  ('apple',14,1),('banana',14,2),('orange',14,3),('bread',14,4),('milk',14,5),('water',14,6),('juice',14,7),('cake',14,8),('egg',14,9),('rice',14,10),('chicken',14,11),('carrot',14,12),('potato',14,13),('tomato',14,14),
  ('face',15,1),('arm',15,2),('leg',15,3),('nose',15,4),('ear',15,5),('eye',15,6),('mouth',15,7),('hair',15,8),('clothes',15,9),('shirt',15,10),('skirt',15,11),('shorts',15,12),('shoes',15,13),('socks',15,14),('jeans',15,15),('sun cream',15,16),
  ('weather',16,1),('sunny',16,2),('windy',16,3),('rainy',16,4),('cold',16,5),('hot',16,6),('winter',16,7),('summer',16,8),('holiday',16,9),('Monday',16,10),('Tuesday',16,11),('Wednesday',16,12),('Thursday',16,13),('Friday',16,14),('Saturday',16,15),('Sunday',16,16),('January',16,17),('February',16,18),('March',16,19),('April',16,20),('May',16,21),('June',16,22),('July',16,23),('August',16,24),('September',16,25),('October',16,26),('November',16,27),('December',16,28),
  ('go',17,1),('work',17,2),('live',17,3),('eat',17,4),('drink',17,5),('read',17,6),('play',17,7),('sleep',17,8),('get up',17,9),('start',17,10),('finish',17,11),('always',17,12),('usually',17,13),('often',17,14),('sometimes',17,15),('never',17,16),('every day',17,17)
)
INSERT OR IGNORE INTO lesson_words(lesson_id,vocabulary_id,sort_order)
SELECT lesson.id, vocabulary.id, mapping.sort_order
FROM mapping
JOIN lessons lesson ON lesson.level='A1' AND lesson.unit_number=mapping.unit_no
JOIN vocabulary ON vocabulary.word=mapping.word AND vocabulary.level='A1'
ORDER BY mapping.unit_no,mapping.sort_order;

WITH mapping(word,unit_no) AS (
  VALUES
  ('hello',1),('goodbye',1),('Good morning',1),('Good afternoon',1),('Good evening',1),('Good night',1),('See you',1),
  ('Please',2),('Thank you',2),('Thanks',2),('You’re welcome',2),('Excuse me',2),('I’m sorry',2),
  ('name',3),('What’s your name?',3),('My name is…',3),('I’m…',4),('You’re…',4),('I’m a student',4),('You’re my friend',4),
  ('friend',5),('Nice to meet you',5),('How are you?',5),('I’m fine, thank you',5),('Where are you from?',5),('I’m from…',5),
  ('number',6),('zero',6),('one',6),('two',6),('three',6),('four',6),('five',6),('six',6),('seven',6),('eight',6),('nine',6),('ten',6),('eleven',6),('twelve',6),('thirteen',6),('fourteen',6),('fifteen',6),('sixteen',6),('seventeen',6),('eighteen',6),('nineteen',6),('twenty',6),('thirty',6),('forty',6),('fifty',6),('sixty',6),('seventy',6),('eighty',6),('ninety',6),('hundred',6),('thousand',6),
  ('country',7),('city',7),('language',7),('Dutch',7),('British',7),('American',7),('German',7),('French',7),('Spanish',7),('Italian',7),('Polish',7),('Russian',7),
  ('doctor',8),('student',8),('teacher',8),('nurse',8),('driver',8),('cook',8),('waiter',8),('manager',8),('engineer',8),('police officer',8),
  ('family',9),('mother',9),('father',9),('sister',9),('brother',9),('grandmother',9),('grandfather',9),('parents',9),('son',9),('daughter',9),('husband',9),('wife',9),
  ('school',10),('pupil',10),('classroom',10),('desk',10),('chair',10),('book',10),('pen',10),('pencil',10),('bag',10),('ruler',10),('eraser',10),
  ('colour',11),('red',11),('blue',11),('green',11),('yellow',11),('black',11),('white',11),('brown',11),('pink',11),('grey',11),('purple',11),('favourite',11),
  ('house',12),('room',12),('kitchen',12),('bedroom',12),('bathroom',12),('garden',12),('table',12),('bed',12),('sofa',12),('lamp',12),('door',12),('window',12),('tree house',12),('upstairs',12),('downstairs',12),
  ('toy',13),('ball',13),('doll',13),('teddy bear',13),('dog',13),('cat',13),('bird',13),('fish',13),('horse',13),('rabbit',13),('elephant',13),('circus',13),('clown',13),('magician',13),('jump',13),
  ('apple',14),('banana',14),('orange',14),('bread',14),('milk',14),('water',14),('juice',14),('cake',14),('egg',14),('rice',14),('chicken',14),('carrot',14),('potato',14),('tomato',14),
  ('face',15),('arm',15),('leg',15),('nose',15),('ear',15),('eye',15),('mouth',15),('hair',15),('clothes',15),('shirt',15),('skirt',15),('shorts',15),('shoes',15),('socks',15),('jeans',15),('sun cream',15),
  ('weather',16),('sunny',16),('windy',16),('rainy',16),('cold',16),('hot',16),('winter',16),('summer',16),('holiday',16),('Monday',16),('Tuesday',16),('Wednesday',16),('Thursday',16),('Friday',16),('Saturday',16),('Sunday',16),('January',16),('February',16),('March',16),('April',16),('May',16),('June',16),('July',16),('August',16),('September',16),('October',16),('November',16),('December',16),
  ('go',17),('work',17),('live',17),('eat',17),('drink',17),('read',17),('play',17),('sleep',17),('get up',17),('start',17),('finish',17),('always',17),('usually',17),('often',17),('sometimes',17),('never',17),('every day',17)
)
UPDATE vocabulary
SET unit_number=(SELECT mapping.unit_no FROM mapping WHERE mapping.word=vocabulary.word)
WHERE level='A1' AND word IN (SELECT word FROM mapping);

-- Precise provenance for Oxford-listed A1 entries. Theme and sequence are editorial decisions.
WITH word_pages(word,pdf_page) AS (
  VALUES
  ('hello',2),('goodbye',2),('name',2),('friend',1),('family',2),('mother',2),('father',2),('sister',3),('brother',1),
  ('grandmother',2),('grandfather',2),('teacher',3),('school',3),('classroom',1),('desk',1),('chair',1),('book',1),
  ('pen',2),('pencil',3),('bag',1),('door',1),('window',4),('house',2),('room',1),('kitchen',2),('bedroom',1),
  ('bathroom',1),('garden',2),('table',3),('bed',1),('lamp',2),('ball',1),('doll',1),('dog',1),('cat',1),('bird',1),
  ('fish',2),('horse',2),('elephant',1),('apple',1),('banana',1),('orange',3),('bread',1),('milk',2),('water',4),
  ('juice',2),('cake',1),('egg',1),('rice',3),('chicken',1),('carrot',1),('potato',3),('tomato',3),('red',1),('blue',1),
  ('face',2),('arm',1),('leg',1),('nose',2),('ear',1),('eye',2),('mouth',2),('hair',1),('clothes',1),('shirt',3),
  ('skirt',3),('jeans',2),('weather',4),('sunny',3),('cold',1),('hot',2),('winter',4),('summer',3),('holiday',2),
  ('favourite',2),('colour',1),('number',1)
)
UPDATE vocabulary
SET source='Слово A1 по Oxford 3000 (PDF стр. ' ||
  (SELECT pdf_page FROM word_pages WHERE word_pages.word=vocabulary.word) ||
  '); тема и порядок авторские'
WHERE level='A1' AND word IN (SELECT word FROM word_pages);

-- Grammar appears inside the relevant lesson, not in a separate learner-facing catalogue.
WITH links(unit_no,grammar_topic_id,sort_order,note) AS (
  VALUES
  (4,34,1,'Сначала готовые модели I am / You are; затем am/is/are, вопросы и отрицания.'),
  (5,34,1,'Повторение to be в коротком диалоге.'),
  (6,3,1,'Числительные, возраст, даты и время в практических репликах.'),
  (7,34,1,'Национальность и страна через I am / You are.'),
  (8,34,1,'Профессии в конструкциях I am a… / He is a…'),
  (8,1,2,'Артикль a/an внутри названий профессий.'),
  (9,39,1,'Притяжательные формы my, your, his, her только в словосочетаниях.'),
  (9,24,2,'Множественное число членов семьи.'),
  (10,1,1,'Артикли a/an/the на знакомых предметах.'),
  (10,38,2,'This/that/these/those с предметами класса.'),
  (11,34,1,'Описания предметов через to be + adjective.'),
  (12,33,1,'There is / There are для описания дома.'),
  (12,40,2,'Предлоги места в реальных комнатах.'),
  (13,35,1,'Have got / has got для описания животных и игрушек.'),
  (13,36,2,'Can / can’t для простых умений и действий.'),
  (14,25,1,'Исчисляемые и неисчисляемые продукты.'),
  (14,26,2,'Some / any / much / many в покупках и просьбах.'),
  (15,37,1,'Present Continuous для действий и одежды сейчас.'),
  (15,39,2,'Притяжательные формы в описании внешности.'),
  (16,3,1,'Время, дни недели, месяцы и даты.'),
  (16,7,2,'Предлоги времени on / in / at в календаре.'),
  (17,41,1,'Present Simple для привычек и распорядка.'),
  (17,42,2,'Do / does в вопросах и отрицаниях.'),
  (17,43,3,'Наречия частотности в описании дня.')
)
INSERT OR IGNORE INTO lesson_grammar_topics(lesson_id,grammar_topic_id,sort_order,teaching_note)
SELECT lesson.id, links.grammar_topic_id, links.sort_order, links.note
FROM links JOIN lessons lesson ON lesson.level='A1' AND lesson.unit_number=links.unit_no;
