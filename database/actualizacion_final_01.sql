-- Ejecutar sobre la base mc_abogados existente, una sola vez (puede repetirse).
BEGIN;
ALTER TABLE mc_abogados.personas
    ADD COLUMN IF NOT EXISTS genero TEXT NOT NULL DEFAULT 'No especificado',
    ADD COLUMN IF NOT EXISTS tratamiento TEXT NOT NULL DEFAULT 'Sin tratamiento';
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'mc_abogados.personas'::regclass AND conname = 'chk_personas_genero') THEN
        ALTER TABLE mc_abogados.personas ADD CONSTRAINT chk_personas_genero CHECK (genero IN ('No especificado','Masculino','Femenino','Otro'));
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'mc_abogados.personas'::regclass AND conname = 'chk_personas_tratamiento') THEN
        ALTER TABLE mc_abogados.personas ADD CONSTRAINT chk_personas_tratamiento CHECK (tratamiento IN ('Sin tratamiento','Automático','Dr.','Dra.'));
    END IF;
END; $$;
COMMIT;
