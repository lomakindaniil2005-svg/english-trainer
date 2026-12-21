-- C1 grammar checkpoints complement the C1 units added in PR #27.
INSERT OR IGNORE INTO lesson_grammar_questions
(id,lesson_id,grammar_topic_id,prompt,options_json,correct_answer,explanation,sort_order)
VALUES
(40,48,49,'Never ___ such a complex case.', '["I have seen","have I seen","I saw"]','have I seen','После Never в начале предложения используется инверсия: вспомогательный глагол ставится перед подлежащим.',1),
(41,49,50,'It was the research team ___ identified the error.', '["who","which","what"]','who','В cleft sentence с It was… that/who используем who, когда выделяем человека.',1),
(42,50,51,'If she had accepted the offer, she ___ in London now.', '["would live","would be living","will live"]','would be living','Смешанное условное: прошлое условие (had accepted) объясняет результат в настоящем (would be living).',1),
(43,51,52,'The lights are on, so they ___ have left.', '["can''t","must","should"]','can''t','Can’t have выражает уверенный вывод о том, что действие в прошлом не произошло.',1),
(44,52,53,'The board recommended that he ___ appointed immediately.', '["is","be","was"]','be','После recommend that в формальном английском используется базовая форма глагола: that he be appointed.',1),
(45,53,54,'I don''t think the plan will work, but I hope ___.', '["so","it","do"]','so','So заменяет целую мысль: I hope so = надеюсь, что это так.',1),
(46,54,55,'___ by the results, the team changed its strategy.', '["Surprising","Surprised","Having surprise"]','Surprised','Причастный оборот с Surprised описывает состояние команды; подразумеваемое подлежащее совпадает с подлежащим главной части.',1),
(47,55,56,'The rapid ___ of costs surprised the board. (INCREASE)', '["increase","increasing","increased"]','increase','Номинализация: после артикля и прилагательного нужен существительный increase.',1),
(48,56,57,'The results ___ suggest a link, but more research is needed.', '["might","must","will"]','might','Might смягчает утверждение и показывает ограниченную уверенность — это hedging.',1),
(49,57,58,'The proposal was expensive; ___, it offered long-term benefits.', '["nevertheless","therefore","similarly"]','nevertheless','Nevertheless вводит контраст: несмотря на высокую цену, предложение имело долгосрочные преимущества.',1);
