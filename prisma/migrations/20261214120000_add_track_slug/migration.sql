BEGIN;

ALTER TABLE "Track"
ADD COLUMN "slug" TEXT;

UPDATE "Track"
SET "slug" = CASE "name"
  WHEN 'Mont-de-Marsan' THEN 'mont-de-marsan'
  WHEN 'Pleyber-Christ' THEN 'pleyber-christ'
  WHEN 'Meulan' THEN 'meulan'
  WHEN 'Mannevillette' THEN 'mannevillette'
  WHEN 'Laferté-sur-Amance' THEN 'laferte-sur-amance'
  WHEN 'Ligugé' THEN 'liguge'
  WHEN 'Saint-Jean-d''Angély' THEN 'saint-jean-d-angely'
  WHEN 'Montauban' THEN 'montauban'
  WHEN 'Monteux' THEN 'monteux'
  WHEN 'Yzeure' THEN 'yzeure'
  WHEN 'Perpignan' THEN 'perpignan'
  WHEN 'Châtillon-la-Palud' THEN 'chatillon-la-palud'
  WHEN 'Liverdy' THEN 'liverdy'
  WHEN 'Grillemont' THEN 'grillemont'
  WHEN 'Toulouse' THEN 'toulouse'
  WHEN 'Le Caillevat' THEN 'le-caillevat'
  ELSE NULL
END;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM "Track" WHERE "slug" IS NULL) THEN
    RAISE EXCEPTION 'Migration interrompue : une ou plusieurs pistes ont un nom non reconnu.';
  END IF;
END $$;

ALTER TABLE "Track"
ALTER COLUMN "slug" SET NOT NULL;

CREATE UNIQUE INDEX "Track_slug_key" ON "Track"("slug");

COMMIT;