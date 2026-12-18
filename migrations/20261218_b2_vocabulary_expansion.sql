-- Enrich B2 with 71 Oxford 3000 items that were not already taught at A1-A2-B1.
-- Themes and sequence are editorial; the learner never sees source metadata.

INSERT OR IGNORE INTO vocabulary
  (word,translation,part_of_speech,example_sentence,example_translation,level,unit_number,source)
VALUES
('campaign','кампания','noun','The company launched a campaign to reach new customers.','Компания запустила кампанию, чтобы привлечь новых клиентов.','B2',1,'Слово B2 по Oxford 3000 (PDF стр. 7); тема и порядок авторские'),
('candidate','кандидат','noun','Each candidate presented a plan to the committee.','Каждый кандидат представил план комитету.','B2',1,'Слово B2 по Oxford 3000 (PDF стр. 7); тема и порядок авторские'),
('commercial','коммерческий; рекламный ролик','adjective/noun','The commercial agreement starts next month.','Коммерческое соглашение вступает в силу в следующем месяце.','B2',1,'Слово B2 по Oxford 3000 (PDF стр. 7); тема и порядок авторские'),
('commission','комиссия','noun','The bank charges a small commission for the transfer.','Банк взимает небольшую комиссию за перевод.','B2',1,'Слово B2 по Oxford 3000 (PDF стр. 10); тема и порядок авторские'),
('committee','комитет','noun','The committee approved the annual budget.','Комитет утвердил годовой бюджет.','B2',1,'Слово B2 по Oxford 3000 (PDF стр. 10); тема и порядок авторские'),
('contract','договор; контракт','noun','Both sides signed the contract on Friday.','Обе стороны подписали договор в пятницу.','B2',1,'Слово B2 по Oxford 3000 (PDF стр. 10); тема и порядок авторские'),
('corporate','корпоративный','adjective','She works in corporate finance.','Она работает в сфере корпоративных финансов.','B2',1,'Слово B2 по Oxford 3000 (PDF стр. 10); тема и порядок авторские'),
('debt','долг; задолженность','noun','The company reduced its debt last year.','В прошлом году компания сократила задолженность.','B2',1,'Слово B2 по Oxford 3000 (PDF стр. 10); тема и порядок авторские'),
('market','рынок','noun','The market changed rapidly after the announcement.','После объявления рынок быстро изменился.','B2',1,'Слово B2 по Oxford 3000 (PDF стр. 8); тема и порядок авторские'),
('majority','большинство','noun','The majority supported the proposal.','Большинство поддержало предложение.','B2',1,'Слово B2 по Oxford 3000 (PDF стр. 11); тема и порядок авторские'),
('wage','заработная плата','noun','Workers asked for a higher hourly wage.','Рабочие попросили повысить почасовую оплату.','B2',1,'Слово B2 по Oxford 3000 (PDF стр. 12); тема и порядок авторские'),
('wealth','богатство; благосостояние','noun','Education can create long-term wealth.','Образование может создавать долгосрочное благосостояние.','B2',1,'Слово B2 по Oxford 3000 (PDF стр. 12); тема и порядок авторские'),
('council','совет','noun','The council discussed the proposed changes.','Совет обсудил предложенные изменения.','B2',2,'Слово B2 по Oxford 3000 (PDF стр. 10); тема и порядок авторские'),
('legal','юридический; законный','adjective','We need legal advice before signing.','Перед подписанием нам нужна юридическая консультация.','B2',2,'Слово B2 по Oxford 3000 (PDF стр. 8); тема и порядок авторские'),
('official','официальный; должностное лицо','adjective/noun','The official report is available online.','Официальный отчёт доступен в интернете.','B2',2,'Слово B2 по Oxford 3000 (PDF стр. 11); тема и порядок авторские'),
('obligation','обязательство','noun','The contract creates a legal obligation.','Договор создаёт юридическое обязательство.','B2',2,'Слово B2 по Oxford 3000 (PDF стр. 11); тема и порядок авторские'),
('conflict','конфликт','noun','The manager helped resolve the conflict.','Менеджер помог разрешить конфликт.','B2',2,'Слово B2 по Oxford 3000 (PDF стр. 10); тема и порядок авторские'),
('crisis','кризис','noun','The organisation responded quickly during the crisis.','Организация быстро отреагировала во время кризиса.','B2',2,'Слово B2 по Oxford 3000 (PDF стр. 10); тема и порядок авторские'),
('offence','правонарушение; обида','noun','The court decided whether an offence had occurred.','Суд решил, имело ли место правонарушение.','B2',2,'Слово B2 по Oxford 3000 (PDF стр. 11); тема и порядок авторские'),
('opposition','оппозиция; сопротивление','noun','The proposal faced strong opposition.','Предложение встретило сильное сопротивление.','B2',2,'Слово B2 по Oxford 3000 (PDF стр. 11); тема и порядок авторские'),
('oppose','выступать против','verb','Several members oppose the new policy.','Несколько участников выступают против новой политики.','B2',2,'Слово B2 по Oxford 3000 (PDF стр. 11); тема и порядок авторские'),
('judge','судья; судить','noun/verb','The judge listened carefully to both sides.','Судья внимательно выслушал обе стороны.','B2',2,'Слово B2 по Oxford 3000 (PDF стр. 8); тема и порядок авторские'),
('innocent','невиновный; невинный','adjective','The evidence showed that he was innocent.','Доказательства показали, что он невиновен.','B2',2,'Слово B2 по Oxford 3000 (PDF стр. 8); тема и порядок авторские'),
('concern','беспокойство; вопрос; касаться','noun/verb','Safety is our main concern.','Безопасность — наша главная забота.','B2',2,'Слово B2 по Oxford 3000 (PDF стр. 10); тема и порядок авторские'),
('category','категория','noun','Place each expense in the correct category.','Отнесите каждый расход к правильной категории.','B2',3,'Слово B2 по Oxford 3000 (PDF стр. 7); тема и порядок авторские'),
('component','компонент; составляющая','noun','Trust is a key component of teamwork.','Доверие — ключевая составляющая командной работы.','B2',3,'Слово B2 по Oxford 3000 (PDF стр. 10); тема и порядок авторские'),
('concentration','концентрация','noun','The task requires a high level of concentration.','Эта задача требует высокой концентрации.','B2',3,'Слово B2 по Oxford 3000 (PDF стр. 10); тема и порядок авторские'),
('concept','концепция; понятие','noun','The concept is difficult to explain in one sentence.','Эту концепцию трудно объяснить одним предложением.','B2',3,'Слово B2 по Oxford 3000 (PDF стр. 10); тема и порядок авторские'),
('consistent','последовательный; стабильный','adjective','We need consistent results across all locations.','Нам нужны стабильные результаты во всех филиалах.','B2',3,'Слово B2 по Oxford 3000 (PDF стр. 10); тема и порядок авторские'),
('construct','строить; конструировать','verb','They plan to construct a new bridge.','Они планируют построить новый мост.','B2',3,'Слово B2 по Oxford 3000 (PDF стр. 10); тема и порядок авторские'),
('construction','строительство; конструкция','noun','The construction will take about two years.','Строительство займёт около двух лет.','B2',3,'Слово B2 по Oxford 3000 (PDF стр. 10); тема и порядок авторские'),
('convert','преобразовывать; конвертировать','verb','The software can convert files into another format.','Программа может преобразовывать файлы в другой формат.','B2',3,'Слово B2 по Oxford 3000 (PDF стр. 10); тема и порядок авторские'),
('modify','изменять; модифицировать','verb','We need to modify the design before production.','Перед производством нам нужно изменить дизайн.','B2',3,'Слово B2 по Oxford 3000 (PDF стр. 11); тема и порядок авторские'),
('monitor','отслеживать; монитор','verb/noun','The team monitors sales every week.','Команда отслеживает продажи каждую неделю.','B2',3,'Слово B2 по Oxford 3000 (PDF стр. 11); тема и порядок авторские'),
('observe','наблюдать; замечать','verb','Researchers observed a significant change.','Исследователи заметили значительное изменение.','B2',3,'Слово B2 по Oxford 3000 (PDF стр. 11); тема и порядок авторские'),
('obtain','получать; добиваться','verb','You must obtain permission before entering.','Перед входом необходимо получить разрешение.','B2',3,'Слово B2 по Oxford 3000 (PDF стр. 11); тема и порядок авторские'),
('contribution','вклад','noun','Her contribution helped the project succeed.','Её вклад помог проекту добиться успеха.','B2',4,'Слово B2 по Oxford 3000 (PDF стр. 10); тема и порядок авторские'),
('crucial','решающий; крайне важный','adjective','Clear communication is crucial to success.','Чёткое общение крайне важно для успеха.','B2',4,'Слово B2 по Oxford 3000 (PDF стр. 10); тема и порядок авторские'),
('influence','влияние; влиять','noun/verb','Social media can influence public opinion.','Социальные сети могут влиять на общественное мнение.','B2',4,'Слово B2 по Oxford 3000 (PDF стр. 8); тема и порядок авторские'),
('maintain','поддерживать; сохранять','verb','It is important to maintain high quality.','Важно поддерживать высокое качество.','B2',4,'Слово B2 по Oxford 3000 (PDF стр. 11); тема и порядок авторские'),
('objective','цель; объективный','noun/adjective','Our main objective is sustainable growth.','Наша главная цель — устойчивый рост.','B2',4,'Слово B2 по Oxford 3000 (PDF стр. 11); тема и порядок авторские'),
('transition','переход; переходный процесс','noun','The transition to the new system was smooth.','Переход на новую систему прошёл гладко.','B2',4,'Слово B2 по Oxford 3000 (PDF стр. 12); тема и порядок авторские'),
('ultimately','в конечном счёте','adverb','Ultimately, the customer makes the decision.','В конечном счёте решение принимает клиент.','B2',4,'Слово B2 по Oxford 3000 (PDF стр. 12); тема и порядок авторские'),
('unique','уникальный','adjective','Each organisation faces unique challenges.','Каждая организация сталкивается с уникальными трудностями.','B2',4,'Слово B2 по Oxford 3000 (PDF стр. 12); тема и порядок авторские'),
('vast','огромный; обширный','adjective','The company operates across a vast region.','Компания работает на огромной территории.','B2',4,'Слово B2 по Oxford 3000 (PDF стр. 12); тема и порядок авторские'),
('vary','различаться; варьироваться','verb','Prices vary depending on the region.','Цены различаются в зависимости от региона.','B2',4,'Слово B2 по Oxford 3000 (PDF стр. 12); тема и порядок авторские'),
('victory','победа','noun','The team celebrated a major victory.','Команда отпраздновала крупную победу.','B2',4,'Слово B2 по Oxford 3000 (PDF стр. 12); тема и порядок авторские'),
('venue','место проведения; площадка','noun','The venue can hold up to five hundred people.','Площадка вмещает до пятисот человек.','B2',4,'Слово B2 по Oxford 3000 (PDF стр. 12); тема и порядок авторские'),
('critic','критик','noun','The critic praised the film’s original approach.','Критик похвалил оригинальный подход фильма.','B2',5,'Слово B2 по Oxford 3000 (PDF стр. 10); тема и порядок авторские'),
('critical','критический; крайне важный','adjective','Accurate data is critical to the decision.','Точные данные крайне важны для принятия решения.','B2',5,'Слово B2 по Oxford 3000 (PDF стр. 10); тема и порядок авторские'),
('criticism','критика','noun','The proposal received criticism from several experts.','Предложение подверглось критике со стороны нескольких экспертов.','B2',5,'Слово B2 по Oxford 3000 (PDF стр. 10); тема и порядок авторские'),
('criterion','критерий','noun','Price is not the only selection criterion.','Цена — не единственный критерий отбора.','B2',5,'Слово B2 по Oxford 3000 (PDF стр. 10); тема и порядок авторские'),
('confidence','уверенность; доверие','noun','The results gave the team confidence.','Результаты придали команде уверенности.','B2',5,'Слово B2 по Oxford 3000 (PDF стр. 10); тема и порядок авторские'),
('contemporary','современный; современник','adjective/noun','The museum focuses on contemporary art.','Музей специализируется на современном искусстве.','B2',5,'Слово B2 по Oxford 3000 (PDF стр. 10); тема и порядок авторские'),
('nevertheless','тем не менее','adverb','The task was difficult; nevertheless, we completed it.','Задача была сложной, но тем не менее мы её завершили.','B2',5,'Слово B2 по Oxford 3000 (PDF стр. 11); тема и порядок авторские'),
('notion','представление; идея','noun','I disagree with the notion that change is always bad.','Я не согласен с идеей, что перемены всегда плохи.','B2',5,'Слово B2 по Oxford 3000 (PDF стр. 11); тема и порядок авторские'),
('numerous','многочисленный; многочисленные','adjective','The report provides numerous examples.','В отчёте приведено множество примеров.','B2',5,'Слово B2 по Oxford 3000 (PDF стр. 11); тема и порядок авторские'),
('occasionally','время от времени; иногда','adverb','We occasionally work from home.','Мы время от времени работаем из дома.','B2',5,'Слово B2 по Oxford 3000 (PDF стр. 11); тема и порядок авторские'),
('whereas','тогда как; в то время как','conjunction','Sales increased, whereas costs fell.','Продажи выросли, тогда как расходы снизились.','B2',5,'Слово B2 по Oxford 3000 (PDF стр. 12); тема и порядок авторские'),
('widely','широко; повсеместно','adverb','The method is widely used in education.','Этот метод широко используется в образовании.','B2',5,'Слово B2 по Oxford 3000 (PDF стр. 12); тема и порядок авторские'),
('client','клиент','noun','The client requested a change to the proposal.','Клиент попросил изменить предложение.','B2',6,'Слово B2 по Oxford 3000 (PDF стр. 7); тема и порядок авторские'),
('competitor','конкурент','noun','Our main competitor lowered its prices.','Наш главный конкурент снизил цены.','B2',6,'Слово B2 по Oxford 3000 (PDF стр. 7); тема и порядок авторские'),
('commitment','обязательство; приверженность','noun','The project requires long-term commitment.','Проект требует долгосрочной приверженности.','B2',6,'Слово B2 по Oxford 3000 (PDF стр. 10); тема и порядок авторские'),
('ingredient','ингредиент; составляющая','noun','Trust is an important ingredient in a strong team.','Доверие — важная составляющая сильной команды.','B2',6,'Слово B2 по Oxford 3000 (PDF стр. 8); тема и порядок авторские'),
('intelligence','интеллект; разведданные','noun','Artificial intelligence is changing many industries.','Искусственный интеллект меняет многие отрасли.','B2',6,'Слово B2 по Oxford 3000 (PDF стр. 8); тема и порядок авторские'),
('intend','намереваться','verb','We intend to complete the project in June.','Мы намерены завершить проект в июне.','B2',6,'Слово B2 по Oxford 3000 (PDF стр. 8); тема и порядок авторские'),
('intention','намерение','noun','I had no intention of changing the agreement.','У меня не было намерения менять соглашение.','B2',6,'Слово B2 по Oxford 3000 (PDF стр. 8); тема и порядок авторские'),
('investigate','расследовать; изучать','verb','The team will investigate the cause of the delay.','Команда изучит причину задержки.','B2',6,'Слово B2 по Oxford 3000 (PDF стр. 8); тема и порядок авторские'),
('leisure','досуг; свободное время','noun','I read during my leisure time.','Я читаю в свободное время.','B2',6,'Слово B2 по Oxford 3000 (PDF стр. 8); тема и порядок авторские'),
('limit','предел; ограничивать','noun/verb','We must limit unnecessary spending.','Мы должны ограничить ненужные расходы.','B2',6,'Слово B2 по Oxford 3000 (PDF стр. 8); тема и порядок авторские'),
('location','местоположение; место','noun','The location is ideal for a new office.','Это место идеально подходит для нового офиса.','B2',6,'Слово B2 по Oxford 3000 (PDF стр. 8); тема и порядок авторские'),
('origin','происхождение; начало','noun','The origin of the problem remains unclear.','Происхождение проблемы остаётся неясным.','B2',6,'Слово B2 по Oxford 3000 (PDF стр. 11); тема и порядок авторские');

WITH mapping(word,unit_no,sort_order) AS (
  VALUES
  ('campaign',1,7),('candidate',1,8),('commercial',1,9),('commission',1,10),('committee',1,11),('contract',1,12),('corporate',1,13),('debt',1,14),('market',1,15),('majority',1,16),('wage',1,17),('wealth',1,18),
  ('council',2,6),('legal',2,7),('official',2,8),('obligation',2,9),('conflict',2,10),('crisis',2,11),('offence',2,12),('opposition',2,13),('oppose',2,14),('judge',2,15),('innocent',2,16),('concern',2,17),
  ('category',3,6),('component',3,7),('concentration',3,8),('concept',3,9),('consistent',3,10),('construct',3,11),('construction',3,12),('convert',3,13),('modify',3,14),('monitor',3,15),('observe',3,16),('obtain',3,17),
  ('contribution',4,7),('crucial',4,8),('influence',4,9),('maintain',4,10),('objective',4,11),('transition',4,12),('ultimately',4,13),('unique',4,14),('vast',4,15),('vary',4,16),('victory',4,17),('venue',4,18),
  ('critic',5,7),('critical',5,8),('criticism',5,9),('criterion',5,10),('confidence',5,11),('contemporary',5,12),('nevertheless',5,13),('notion',5,14),('numerous',5,15),('occasionally',5,16),('whereas',5,17),('widely',5,18),
  ('client',6,5),('competitor',6,6),('commitment',6,7),('ingredient',6,8),('intelligence',6,9),('intend',6,10),('intention',6,11),('investigate',6,12),('leisure',6,13),('limit',6,14),('location',6,15),('origin',6,16)
)
INSERT OR IGNORE INTO lesson_words(lesson_id,vocabulary_id,sort_order)
SELECT lesson.id,vocabulary.id,mapping.sort_order
FROM mapping
JOIN lessons lesson ON lesson.level='B2' AND lesson.unit_number=mapping.unit_no
JOIN vocabulary ON vocabulary.word=mapping.word AND vocabulary.level='B2'
ORDER BY mapping.unit_no,mapping.sort_order;

WITH mapping(word,unit_no) AS (
  VALUES
  ('campaign',1),('candidate',1),('commercial',1),('commission',1),('committee',1),('contract',1),('corporate',1),('debt',1),('market',1),('majority',1),('wage',1),('wealth',1),
  ('council',2),('legal',2),('official',2),('obligation',2),('conflict',2),('crisis',2),('offence',2),('opposition',2),('oppose',2),('judge',2),('innocent',2),('concern',2),
  ('category',3),('component',3),('concentration',3),('concept',3),('consistent',3),('construct',3),('construction',3),('convert',3),('modify',3),('monitor',3),('observe',3),('obtain',3),
  ('contribution',4),('crucial',4),('influence',4),('maintain',4),('objective',4),('transition',4),('ultimately',4),('unique',4),('vast',4),('vary',4),('victory',4),('venue',4),
  ('critic',5),('critical',5),('criticism',5),('criterion',5),('confidence',5),('contemporary',5),('nevertheless',5),('notion',5),('numerous',5),('occasionally',5),('whereas',5),('widely',5),
  ('client',6),('competitor',6),('commitment',6),('ingredient',6),('intelligence',6),('intend',6),('intention',6),('investigate',6),('leisure',6),('limit',6),('location',6),('origin',6)
)
UPDATE vocabulary
SET unit_number=(SELECT mapping.unit_no FROM mapping WHERE mapping.word=vocabulary.word)
WHERE level='B2' AND word IN (SELECT word FROM mapping);
