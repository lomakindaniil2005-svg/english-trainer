-- Keep C1.12 focused on register and collocation; hedging is introduced in C1.9.
UPDATE grammar_topics
SET title='Регистровая точность и устойчивые коллокации',
    explanation='Выбирай сочетания, которые естественно звучат в академической и профессиональной коммуникации. Учитывай регистр: нейтральное или формальное слово может быть уместнее разговорного синонима. Сравнивай не только значение, но и типичную сочетаемость.',
    examples_json='[{"en":"The committee rejected the proposal after reviewing the evidence.","ru":"Комитет отклонил предложение после рассмотрения доказательств.","note":"Rejected the proposal — нейтральная формальная коллокация."},{"en":"The report provides a comprehensive overview of the findings.","ru":"В отчёте представлен всесторонний обзор результатов.","note":"Provide an overview — естественное формальное сочетание."}]'
WHERE topic_key='c1_register_collocation_stance'
  AND level='C1'
  AND title='Register and collocation and calibrated stance';

UPDATE lesson_theory
SET learning_goal='Choose natural collocations and an appropriate level of formality in academic and professional communication.',
    intro='На C1 важно не только знать значение слова, но и выбирать естественное сочетание и подходящий регистр. Разговорная фраза может быть грамматически правильной, но неуместной в исследовательском отчёте или официальном письме.',
    sections_json='[{"heading":"Коллокации и регистр","body":"Сопоставляй нейтральные, формальные и разговорные варианты. В академическом тексте уместны reject a proposal, conduct research, provide an overview и compelling evidence. Разговорные варианты вроде give something the thumbs-down или chuck something out могут передавать похожую мысль, но не подходят для формального отчёта. Проверяй типичную сочетаемость глагола и дополнения."}]',
    examples_json='[{"en":"The committee rejected the proposal after reviewing the evidence.","ru":"Комитет отклонил предложение после рассмотрения доказательств.","note":"Нейтральный формальный стиль."},{"en":"The report provides a comprehensive overview of the findings.","ru":"В отчёте представлен всесторонний обзор результатов.","note":"Формальная коллокация provide an overview."}]',
    common_errors_json='[{"wrong":"The committee gave the proposal the thumbs-down.","right":"The committee rejected the proposal.","why":"Первый вариант разговорный; в формальном отчёте предпочтителен нейтральный глагол reject."}]',
    takeaway='Оценивай сочетание по трём параметрам: значение, естественная сочетаемость и уместность регистра.'
WHERE lesson_id=(SELECT id FROM lessons WHERE level='C1' AND unit_number=12)
  AND title='C1.12 Register, collocation and calibrated stance';

UPDATE lesson_grammar_questions
SET prompt='In a formal research report, choose the most appropriate verb: The committee ___ the proposal after reviewing the evidence.',
    options_json='["rejected","gave the proposal the thumbs-down on","chucked out"]',
    correct_answer='rejected',
    explanation='Reject a proposal — естественная нейтральная коллокация для академического и профессионального текста. Остальные варианты разговорные и не подходят для формального отчёта.'
WHERE id=63
  AND lesson_id=(SELECT id FROM lessons WHERE level='C1' AND unit_number=12)
  AND prompt='Choose the most natural collocation.';
