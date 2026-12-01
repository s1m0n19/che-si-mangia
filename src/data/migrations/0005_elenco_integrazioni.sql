-- Integrazioni all'elenco degli ingredienti (fase 1, 2026-12-01), emerse caricando le ricette di esempio.
-- Approvate dall'utente: acqua tra i condimenti, "marmellata di albicocche" come sinonimo, albume e scorza d'arancia aggiunti.
-- Ogni inserimento salta i nomi già presenti (nel ramo dev alcuni li ha creati scripts/esempi/carica-esempi.ts).
-- Le varianti in famiglie esistenti ereditano le proprietà (colonne a NULL) [D34].
INSERT INTO "ingredient_family" ("nome", "categoria", "glutine", "lattosio", "carne_pesce", "origine_animale")
SELECT v.nome, v.categoria, false, false, false, false
FROM (VALUES
('bicarbonato', 'Dolci e pasticceria'),
('acqua', 'Oli, grassi, aceti e condimenti')
) AS v(nome, categoria)
WHERE NOT EXISTS (SELECT 1 FROM "ingredient_family" f WHERE lower(f."nome") = lower(v.nome));
--> statement-breakpoint
INSERT INTO "ingredient_variant" ("family_id", "nome")
SELECT f."id", v.nome
FROM (VALUES
('uovo', 'tuorlo'),
('uovo', 'albume'),
('limone', 'scorza di limone'),
('arancia', 'scorza d''arancia'),
('latte', 'latticello'),
('pasta', 'maccheroni'),
('ricotta', 'ricotta salata'),
('riso', 'riso parboiled'),
('bicarbonato', 'bicarbonato'),
('acqua', 'acqua')
) AS v(famiglia, nome)
JOIN "ingredient_family" f ON f."nome" = v.famiglia
WHERE NOT EXISTS (SELECT 1 FROM "ingredient_variant" x WHERE lower(x."nome") = lower(v.nome));
--> statement-breakpoint
INSERT INTO "ingredient_synonym" ("variant_id", "testo")
SELECT iv."id", s.testo
FROM (VALUES
('tuorlo', 'tuorli'),
('tuorlo', 'tuorlo d''uovo'),
('tuorlo', 'rosso d''uovo'),
('albume', 'albumi'),
('albume', 'chiara d''uovo'),
('albume', 'chiare d''uovo'),
('scorza di limone', 'buccia di limone'),
('scorza di limone', 'scorza grattugiata di limone'),
('scorza d''arancia', 'scorza di arancia'),
('scorza d''arancia', 'buccia d''arancia'),
('latticello', 'buttermilk'),
('maccheroni', 'maccherone'),
('bicarbonato', 'bicarbonato di sodio'),
('marmellata', 'marmellata di albicocche'),
('burro', 'burro non salato'),
('burro', 'burro dolce'),
('farina', 'farina di frumento'),
('farina', 'farina di grano tenero'),
('zucchero di canna', 'zucchero di canna bruno'),
('zucchero di canna', 'zucchero bruno'),
('goccia di cioccolato', 'goccia di cioccolato fondente'),
('goccia di cioccolato', 'goccia di cioccolato semifondente'),
('lievito per dolci', 'lievito in polvere'),
('lievito per dolci', 'lievito in polvere per dolci'),
('giardiniera', 'giardiniera sott''olio'),
('tonno', 'tonno in scatola'),
('tonno', 'tonno in lattina')
) AS s(variante, testo)
JOIN "ingredient_variant" iv ON iv."nome" = s.variante
WHERE NOT EXISTS (SELECT 1 FROM "ingredient_synonym" x WHERE lower(x."testo") = lower(s.testo))
  AND NOT EXISTS (SELECT 1 FROM "ingredient_variant" x WHERE lower(x."nome") = lower(s.testo));
