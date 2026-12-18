-- One reviewed grammar checkpoint in every lesson that teaches a grammar topic.
ALTER TABLE lesson_session_items ADD COLUMN grammar_question_id INTEGER;
CREATE TABLE IF NOT EXISTS lesson_grammar_questions (
  id INTEGER PRIMARY KEY,
  lesson_id INTEGER NOT NULL,
  grammar_topic_id INTEGER NOT NULL,
  prompt TEXT NOT NULL,
  options_json TEXT NOT NULL,
  correct_answer TEXT NOT NULL,
  explanation TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY(lesson_id) REFERENCES lessons(id) ON DELETE CASCADE,
  FOREIGN KEY(grammar_topic_id) REFERENCES grammar_topics(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_lesson_grammar_questions_lesson ON lesson_grammar_questions(lesson_id,sort_order);
CREATE INDEX IF NOT EXISTS idx_session_grammar_question ON lesson_session_items(session_id,grammar_question_id);
INSERT OR IGNORE INTO lesson_grammar_questions
(id,lesson_id,grammar_topic_id,prompt,options_json,correct_answer,explanation,sort_order)
VALUES
(1,20,34,'Choose the correct form: I ___ a student.','["am","is","are"]','is','With he, she and it, use is. I use am; you, we and they use are.',1),
(2,21,34,'Complete the question: ___ you from Spain?','["Am","Is","Are"]','Are','In a question with you, put are before the subject: Are you…?',1),
(3,22,3,'Which date is written correctly in British English?','["the twenty-first of May","the twenty-one of May","the twenty-first May"]','the twenty-first of May','Use an ordinal number for the day: the twenty-first of May.',1),
(4,23,34,'Choose the correct form: They ___ from Canada.','["am","is","are"]','are','They takes are: They are from Canada.',1),
(5,24,1,'Choose the correct article: He''s ___ engineer.','["a","an","the"]','an','Engineer begins with a vowel sound, so use an.',1),
(6,25,39,'This is Anna. ___ brother is a doctor.','["Her","His","She"]','Her','Use her before a noun to show that something belongs to a female person.',1),
(7,26,1,'Choose the correct phrase: I have ___ books.','["a","an","some"]','some','Books are countable plural nouns. Some is used naturally in affirmative sentences.',1),
(8,27,34,'Complete the sentence: The sky ___ blue.','["am","is","are"]','is','The sky is singular, so use is.',1),
(9,28,33,'___ two chairs in the room.','["There is","There are","It is"]','There are','Use there are with plural nouns: two chairs.',1),
(10,29,35,'She ___ a small dog.','["have got","has got","is got"]','has got','Use has got with he, she and it.',1),
(11,30,25,'There are ___ apples on the table.','["much","many","any"]','many','Apples are countable plural nouns, so use how many.',1),
(12,31,37,'Look! He ___ a blue shirt.','["wears","is wearing","wear"]','is wearing','Present Continuous is am/is/are + verb-ing for an action happening now.',1),
(13,32,7,'My birthday is ___ June.','["at","on","in"]','in','Use in with months: in June.',1),
(14,33,41,'She ___ to work every day.','["go","goes","is going"]','goes','In Present Simple, add -s to the verb with he, she and it.',1),
(15,34,16,'Look at those clouds! It ___ rain.','["will","is going to","rains"]','is going to','Use be going to for a prediction based on evidence you can see now.',1),
(16,35,41,'He ___ up at seven every day.','["get","gets","is getting"]','gets','Use Present Simple for routines. With he, add -s: gets up.',1),
(17,36,36,'I ___ swim, but I can''t dive.','["can","am","do"]','can','Use can + the base form of a verb to talk about ability.',1),
(18,37,48,'This route is ___ than the old one.','["short","shorter","the shortest"]','shorter','Use the comparative form with than: shorter than.',1),
(19,38,1,'We have ___ history lesson today.','["a","an","the"]','a','Use a before a consonant sound. History begins with the /h/ sound.',1),
(20,39,45,'We ___ our friends yesterday.','["visit","visited","have visit"]','visited','Use Past Simple for a finished action at a definite past time: yesterday.',1),
(21,40,25,'How ___ water do you need?','["many","much","few"]','much','Water is uncountable, so use how much.',1),
(22,41,37,'I''m busy now. I ___ an email.','["write","am writing","writes"]','am writing','Use Present Continuous for an action happening now: am + writing.',1),
(23,12,14,'I ___ this report already.','["finished","have finished","finish"]','have finished','Present Perfect connects a past action with the present; already commonly appears with it.',1),
(24,1,23,'She is ___ excellent cook.','["a","an","the"]','an','Use an before a vowel sound: an excellent cook.',1),
(25,2,27,'Choose the natural phrase:','["a leather black bag","a black leather bag","a bag black leather"]','a black leather bag','Opinion and colour usually come before material: a black leather bag.',1),
(26,3,32,'She''s responsible ___ customer accounts.','["for","to","at"]','for','The adjective responsible is followed by the preposition for.',1),
(27,4,13,'Direct speech: “I am busy.” Reported speech: He said he ___ busy.','["is","was","has been"]','was','In ordinary reported speech after said, am often shifts back to was.',1),
(28,5,18,'The lights are off and the house is empty. They ___ be at home.','["must","can''t","should"]','can''t','Can''t expresses a strong negative deduction: the evidence makes it impossible or very unlikely.',1),
(29,6,15,'When I arrived, they ___ dinner.','["had","were having","have had"]','were having','Use Past Continuous for an action in progress when another past event happened.',1),
(30,7,21,'If I had more time, I ___ another language.','["learn","will learn","would learn"]','would learn','Second conditional: If + Past Simple, would + base verb.',1),
(31,8,28,'She decided ___ a new job.','["to apply for","applying for","apply for"]','to apply for','Decide is followed by the to-infinitive: decide to do something.',1),
(32,9,29,'Please ___ the form before Friday.','["fill in","look after","turn up"]','fill in','Fill in means complete a form by adding the required information.',1),
(33,10,31,'The team needs a more ___ solution. (CREATE)','["creative","creation","creatively"]','creative','An adjective is needed before the noun solution: creative.',1),
(34,42,18,'The figures are incomplete; the final cost ___ be higher.','["might","mustn''t","can''t"]','might','Might expresses possibility when the evidence is incomplete.',1),
(35,43,21,'If the company had acted sooner, it ___ the loss.','["avoided","would avoid","would have avoided"]','would have avoided','Third conditional: If + Past Perfect, would have + past participle.',1),
(36,44,15,'By the time the audit began, the team ___ the records.','["had reviewed","has reviewed","was reviewing"]','had reviewed','Past Perfect describes an action completed before another past event.',1),
(37,45,19,'The report, ___ was published yesterday, contains the new figures.','["who","which","where"]','which','Use which for a thing in a non-defining relative clause.',1),
(38,46,23,'She was appointed ___ head of the department.','["a","the","—"]','—','Do not use an article before a role after appoint: appointed head of the department.',1),
(39,47,28,'The board agreed ___ the proposal.','["reviewing","to review","review"]','to review','Agree is followed by the to-infinitive: agree to do something.',1);
