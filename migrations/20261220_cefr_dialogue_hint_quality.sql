-- Replace answer-shaped hints with strategy prompts across A1-C1 dialogues.
-- The hint should direct the learner's thinking, not supply reusable wording.
UPDATE dialogue_turns SET hint='Сообщи своё имя, затем поддержи разговор встречным вопросом.'
WHERE scenario_key='a1_first_meeting' AND turn_number=1;
UPDATE dialogue_turns SET hint='Назови место, откуда ты родом, и верни собеседнику тот же вопрос.'
WHERE scenario_key='a1_first_meeting' AND turn_number=2;
UPDATE dialogue_turns SET hint='Расскажи о своей работе или учёбе, затем пригласи собеседника поделиться.'
WHERE scenario_key='a1_first_meeting' AND turn_number=3;
UPDATE dialogue_turns SET hint='Отреагируй на завершение беседы и выбери уместный способ попрощаться.'
WHERE scenario_key='a1_first_meeting' AND turn_number=4;

UPDATE dialogue_turns SET hint='Сформулируй просьбу о регистрации и сообщи, что бронирование уже оформлено.'
WHERE scenario_key='a2_hotel_checkin' AND turn_number=1;
UPDATE dialogue_turns SET hint='Назови имя, по которому сотрудник сможет найти запись о бронировании.'
WHERE scenario_key='a2_hotel_checkin' AND turn_number=2;
UPDATE dialogue_turns SET hint='Вежливо откажись от дополнительной услуги и уточни нужное место.'
WHERE scenario_key='a2_hotel_checkin' AND turn_number=3;
UPDATE dialogue_turns SET hint='Поблагодари сотрудника и уточни время, когда нужно освободить номер.'
WHERE scenario_key='a2_hotel_checkin' AND turn_number=4;

UPDATE dialogue_turns SET hint='Сначала сообщи идентификатор заказа, затем обозначь, когда ожидалась доставка.'
WHERE scenario_key='b1_late_delivery' AND turn_number=1;
UPDATE dialogue_turns SET hint='Расскажи, какую проверку ты уже провёл, и сообщи её результат.'
WHERE scenario_key='b1_late_delivery' AND turn_number=2;
UPDATE dialogue_turns SET hint='Вырази предпочтение и отдельно запроси конкретный срок решения.'
WHERE scenario_key='b1_late_delivery' AND turn_number=3;
UPDATE dialogue_turns SET hint='Подтверди предложенный вариант и добавь запасной способ получения посылки.'
WHERE scenario_key='b1_late_delivery' AND turn_number=4;

UPDATE dialogue_turns SET hint='Сопоставь срок и объём работ; сформулируй условие реалистичного обязательства.'
WHERE scenario_key='b2_project_negotiation' AND turn_number=1;
UPDATE dialogue_turns SET hint='Раздели обязательные функции и те элементы, перенос которых не разрушит основную ценность.'
WHERE scenario_key='b2_project_negotiation' AND turn_number=2;
UPDATE dialogue_turns SET hint='Предложи поэтапное решение: временный вариант сейчас и завершение позже.'
WHERE scenario_key='b2_project_negotiation' AND turn_number=3;
UPDATE dialogue_turns SET hint='Подтверди план, сохранив оговорку о внешнем согласовании.'
WHERE scenario_key='b2_project_negotiation' AND turn_number=4;

UPDATE dialogue_turns SET hint='Оцени категоричность исходного утверждения и обозначь факторы, влияющие на результат.'
WHERE scenario_key='c1_policy_debate' AND turn_number=1;
UPDATE dialogue_turns SET hint='Признай возможный недостаток, затем проверь, следует ли из него общий вывод.'
WHERE scenario_key='c1_policy_debate' AND turn_number=2;
UPDATE dialogue_turns SET hint='Назови несколько организационных мер и свяжи их с общей целью.'
WHERE scenario_key='c1_policy_debate' AND turn_number=3;
UPDATE dialogue_turns SET hint='Подведи итог и обозначь условия, от которых зависит твоя оценка.'
WHERE scenario_key='c1_policy_debate' AND turn_number=4;
