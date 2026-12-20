-- Keep Pre-A1 dialogue hints supportive without supplying the target reply.
UPDATE dialogue_turns
SET hint='Начни с приветствия. Затем назови себя одной короткой фразой.'
WHERE scenario_key='pre_a1_basic_contact' AND turn_number=1
  AND hint='Начни с Hello или Hi. Затем используй My name is… или I’m…';

UPDATE dialogue_turns
SET hint='Используй вежливую формулу, которой обычно отвечают на слова о приятном знакомстве.'
WHERE scenario_key='pre_a1_basic_contact' AND turn_number=2
  AND hint='Повтори фразу Nice to meet you и добавь too.';

UPDATE dialogue_turns
SET hint='Заверши разговор короткой вежливой фразой.'
WHERE scenario_key='pre_a1_basic_contact' AND turn_number=4
  AND hint='Выбери короткую формулу прощания: Goodbye или Bye.';
