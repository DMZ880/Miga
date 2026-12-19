-- Análisis consumidos por cada usuario y día (fecha local AAAA-MM-DD).
CREATE TABLE IF NOT EXISTS uso_diario (
  uid TEXT NOT NULL,
  dia TEXT NOT NULL,
  usos INTEGER NOT NULL DEFAULT 0 CHECK (usos >= 0),
  PRIMARY KEY (uid, dia)
) WITHOUT ROWID;

-- Para borrar rápido los días antiguos.
CREATE INDEX IF NOT EXISTS uso_diario_dia ON uso_diario (dia);
