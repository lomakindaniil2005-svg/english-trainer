-- Keep dialogue hints strategic: they may identify the communicative move, but must not supply English answer wording.
-- Content-only updates; no learner records, attempts, or progress are modified.

UPDATE dialogue_turns SET hint='Сообщи своё имя и задай собеседнику вопрос о нём.'
WHERE scenario_key='a1_first_meeting' AND turn_number=1;
UPDATE dialogue_turns SET hint='Назови страну или город и задай такой же вопрос в ответ.'
WHERE scenario_key='a1_first_meeting' AND turn_number=2;
UPDATE dialogue_turns SET hint='Кратко опиши, чем занимаешься, и поддержи разговор встречным вопросом.'
WHERE scenario_key='a1_first_meeting' AND turn_number=3;
UPDATE dialogue_turns SET hint='Ответь на доброжелательную реплику и вежливо заверши беседу.'
WHERE scenario_key='a1_first_meeting' AND turn_number=4;

UPDATE dialogue_turns SET hint='Сформулируй вежливую просьбу о заселении и упомяни, что номер заранее забронирован.'
WHERE scenario_key='a2_hotel_checkin' AND turn_number=1;
UPDATE dialogue_turns SET hint='Назови имя, которое указал при оформлении бронирования.'
WHERE scenario_key='a2_hotel_checkin' AND turn_number=2;
UPDATE dialogue_turns SET hint='Вежливо отклони предложение дополнительной услуги и уточни местонахождение нужного помещения.'
WHERE scenario_key='a2_hotel_checkin' AND turn_number=3;
UPDATE dialogue_turns SET hint='Поблагодари сотрудника и задай вопрос о времени освобождения номера.'
WHERE scenario_key='a2_hotel_checkin' AND turn_number=4;

UPDATE dialogue_turns SET hint='Назови номер заказа и сопоставь обещанный срок с текущей ситуацией.'
WHERE scenario_key='b1_late_delivery' AND turn_number=1;
UPDATE dialogue_turns SET hint='Сообщи о выполненной проверке и её результате, выбрав время, которое связывает прошлое действие с настоящим.'
WHERE scenario_key='b1_late_delivery' AND turn_number=2;
UPDATE dialogue_turns SET hint='Выбери предпочтительный вариант решения и попроси уточнить срок его выполнения.'
WHERE scenario_key='b1_late_delivery' AND turn_number=3;
UPDATE dialogue_turns SET hint='Подтверди согласие и добавь условие на случай, если тебя не будет дома.'
WHERE scenario_key='b1_late_delivery' AND turn_number=4;

UPDATE dialogue_turns SET hint='Обозначь, при каком изменении объёма работ обязательство по сроку становится реалистичным.'
WHERE scenario_key='b2_project_negotiation' AND turn_number=1;
UPDATE dialogue_turns SET hint='Предложи отложить второстепенную часть проекта, сохранив основную функциональность.'
WHERE scenario_key='b2_project_negotiation' AND turn_number=2;
UPDATE dialogue_turns SET hint='Опиши временный вариант и последующий полный выпуск, сохранив порядок этапов.'
WHERE scenario_key='b2_project_negotiation' AND turn_number=3;
UPDATE dialogue_turns SET hint='Подтверди договорённость с оговоркой о необходимости согласия клиента.'
WHERE scenario_key='b2_project_negotiation' AND turn_number=4;

UPDATE dialogue_turns SET hint='Оспорь чрезмерно категоричную формулировку и обозначь факторы, от которых зависит результат.'
WHERE scenario_key='c1_policy_debate' AND turn_number=1;
UPDATE dialogue_turns SET hint='Признай обоснованную часть возражения, но не принимай его вывод автоматически.'
WHERE scenario_key='c1_policy_debate' AND turn_number=2;
UPDATE dialogue_turns SET hint='Предложи несколько конкретных мер и объясни их общую пользу.'
WHERE scenario_key='c1_policy_debate' AND turn_number=3;
UPDATE dialogue_turns SET hint='Подведи итог, сохранив нюансы и условия, влияющие на оценку.'
WHERE scenario_key='c1_policy_debate' AND turn_number=4;

UPDATE dialogue_turns SET hint='Начни с приветствия. Затем назови себя одной короткой фразой.'
WHERE scenario_key='pre_a1_basic_contact' AND turn_number=1;
UPDATE dialogue_turns SET hint='Используй вежливую формулу в ответ на слова о приятном знакомстве.'
WHERE scenario_key='pre_a1_basic_contact' AND turn_number=2;
UPDATE dialogue_turns SET hint='Назови своё самочувствие одним коротким предложением.'
WHERE scenario_key='pre_a1_basic_contact' AND turn_number=3;
UPDATE dialogue_turns SET hint='Заверши разговор короткой вежливой фразой.'
WHERE scenario_key='pre_a1_basic_contact' AND turn_number=4;
