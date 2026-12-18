-- Esquema de la base de datos (SQLite)
CREATE TABLE IF NOT EXISTS usuarios (
  id          INTEGER PRIMARY KEY,
  usuario     TEXT NOT NULL UNIQUE,
  nombre      TEXT NOT NULL,
  clave_hash  TEXT NOT NULL,
  rol         TEXT NOT NULL CHECK (rol IN ('admin', 'operador'))
);

CREATE TABLE IF NOT EXISTS sesiones (
  token_hash  TEXT PRIMARY KEY,
  usuario_id  INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  expira_en   INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS productos (
  id               INTEGER PRIMARY KEY,
  codigo           TEXT NOT NULL UNIQUE,
  nombre           TEXT NOT NULL,
  precio           INTEGER NOT NULL CHECK (precio >= 0),
  stock            INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  demanda_diaria   INTEGER NOT NULL CHECK (demanda_diaria >= 0),
  dias_entrega     INTEGER NOT NULL CHECK (dias_entrega >= 0),
  stock_seguridad  INTEGER NOT NULL CHECK (stock_seguridad >= 0),
  stock_maximo     INTEGER NOT NULL CHECK (stock_maximo > 0),
  activo           INTEGER NOT NULL DEFAULT 1 CHECK (activo IN (0, 1))
);

CREATE TABLE IF NOT EXISTS movimientos (
  id           INTEGER PRIMARY KEY,
  producto_id  INTEGER NOT NULL REFERENCES productos(id),
  usuario_id   INTEGER NOT NULL REFERENCES usuarios(id),
  tipo         TEXT NOT NULL CHECK (tipo IN ('entrada', 'salida')),
  cantidad     INTEGER NOT NULL CHECK (cantidad > 0),
  nota         TEXT NOT NULL DEFAULT '',
  fecha        TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_movimientos_producto ON movimientos (producto_id);
