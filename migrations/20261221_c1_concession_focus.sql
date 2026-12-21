-- Keep C1.11 focused on concession and qualification; result linkers are introduced in C1.10.
UPDATE grammar_topics
SET title='Advanced concession and qualification',
    explanation='Используй уступительные конструкции, чтобы показать ограничение или контраргумент, не смешивая их со следствием. Notwithstanding обычно вводит существительную группу; albeit присоединяет краткую уступительную характеристику; insofar as ограничивает область утверждения. Выбирай конструкцию по грамматической форме и логике.',
    examples_json='[{"en":"Notwithstanding the substantial cost, the board approved the project.","ru":"Несмотря на значительную стоимость, совет одобрил проект.","note":"Notwithstanding + noun phrase."},{"en":"The proposal is promising, albeit costly.","ru":"Предложение многообещающее, хотя и дорогостоящее.","note":"Albeit + adjective."},{"en":"The claim is valid insofar as the data are accurate.","ru":"Утверждение справедливо в той мере, в какой данные точны.","note":"Insofar as ограничивает область утверждения."}]'
WHERE topic_key='c1_advanced_linking_concession'
  AND level='C1'
  AND title='Advanced linking: concession and consequence';

UPDATE lesson_theory
SET learning_goal='Express concession and qualify claims precisely, choosing structures that fit the grammar and scope of the sentence.',
    intro='В C1.11 сосредоточься на уступке и ограничении аргумента. Эти конструкции показывают, что тезис остаётся верным несмотря на препятствие или только в определённых пределах. Не путай их со связками следствия, которые уже изучались в C1.10.',
    sections_json='[{"heading":"1. Notwithstanding + noun phrase","body":"Notwithstanding вводит препятствие или контраргумент: Notwithstanding the delay, the launch went ahead. После него можно поставить существительную группу; не используй его как замену союзу перед обычным придаточным с подлежащим и сказуемым."},{"heading":"2. Albeit и краткая уступка","body":"Albeit обычно присоединяет краткую характеристику: albeit limited, albeit costly, albeit reluctantly. Для полной придаточной части чаще выбирай although или even though."},{"heading":"3. Insofar as и границы тезиса","body":"Insofar as означает «в той мере, в какой» и ограничивает область действия утверждения: The claim is valid insofar as the data are accurate. Уточняй, при каких условиях вывод сохраняет силу."},{"heading":"4. Выбор по структуре","body":"Сначала определи, что следует после связки: существительная группа, краткая характеристика или придаточная часть. Затем проверь логическое отношение. Уступка не означает, что второе событие стало результатом первого."}]',
    examples_json='[{"en":"Notwithstanding the substantial cost, the board approved the project.","ru":"Несмотря на значительную стоимость, совет одобрил проект.","note":"Notwithstanding + noun phrase."},{"en":"The proposal is promising, albeit costly.","ru":"Предложение многообещающее, хотя и дорогостоящее.","note":"Albeit + adjective."},{"en":"The claim is valid insofar as the data are accurate.","ru":"Утверждение справедливо в той мере, в какой данные точны.","note":"Insofar as ограничивает тезис."}]',
    common_errors_json='[{"wrong":"Despite the project was expensive, it went ahead.","right":"Despite the high cost, the project went ahead. / Although the project was expensive, it went ahead.","why":"Despite требует существительную группу или форму -ing; although вводит придаточную часть."},{"wrong":"The proposal was accepted, albeit several reviewers objected.","right":"The proposal was accepted, although several reviewers objected. / The proposal was accepted, albeit with reservations.","why":"Albeit обычно вводит краткую уступительную конструкцию, а не полную finite clause."}]',
    takeaway='Для уступки выбирай конструкцию по форме следующей части: notwithstanding + noun phrase, albeit + краткая характеристика, insofar as + clause с ограничением тезиса.'
WHERE lesson_id=(SELECT id FROM lessons WHERE level='C1' AND unit_number=11)
  AND title='C1.11 Cohesion, concession and logical precision';

UPDATE lesson_grammar_questions
SET prompt='Choose the linker that correctly introduces a concessive noun phrase: ___ the substantial cost, the board approved the project.',
    options_json='["Notwithstanding","Thereby","Whereby"]',
    correct_answer='Notwithstanding',
    explanation='Notwithstanding вводит уступку перед существительной группой: notwithstanding the substantial cost. Thereby обозначает результат действия, а whereby вводит способ или механизм; ни одно из них не выражает здесь уступку.',
    sort_order=1
WHERE id=62
  AND lesson_id=(SELECT id FROM lessons WHERE level='C1' AND unit_number=11)
  AND prompt='Choose the correct linker: The system was redesigned, ___ improving reliability.';
