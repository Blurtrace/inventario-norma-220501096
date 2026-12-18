import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';

// Abre la base de datos y crea las tablas si todavía no existen.
export function abrirBd(ruta) {
  if (ruta !== ':memory:') mkdirSync(dirname(ruta), { recursive: true });
  const bd = new DatabaseSync(ruta);
  bd.exec('PRAGMA foreign_keys = ON');
  bd.exec(readFileSync(new URL('./esquema.sql', import.meta.url), 'utf8'));
  return bd;
}

// Ejecuta varias operaciones como una sola: o se guardan todas, o ninguna.
export function enTransaccion(bd, operacion) {
  bd.exec('BEGIN IMMEDIATE');
  try {
    const resultado = operacion();
    bd.exec('COMMIT');
    return resultado;
  } catch (error) {
    bd.exec('ROLLBACK');
    throw error;
  }
}
