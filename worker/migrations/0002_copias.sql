-- Copia en la nube de los datos de la app (Fase 4). Solo para cuentas de Google.
-- El Worker no interpreta los datos: guarda el JSON que manda la app, partido en trozos
-- para no pasar del tamaño máximo de una fila de D1 (2 MB).
CREATE TABLE IF NOT EXISTS copias (
  uid TEXT PRIMARY KEY,
  -- Cuándo se guardó (ISO 8601, UTC)
  actualizada TEXT NOT NULL,
  partes INTEGER NOT NULL CHECK (partes > 0),
  bytes INTEGER NOT NULL CHECK (bytes > 0)
) WITHOUT ROWID;

CREATE TABLE IF NOT EXISTS copias_partes (
  uid TEXT NOT NULL,
  parte INTEGER NOT NULL CHECK (parte >= 0),
  datos TEXT NOT NULL,
  PRIMARY KEY (uid, parte)
) WITHOUT ROWID;
