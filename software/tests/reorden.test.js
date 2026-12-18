import test from 'node:test';
import assert from 'node:assert/strict';
import { calcularReorden } from '../src/servicios/reorden.js';

const base = { demanda_diaria: 10, dias_entrega: 3, stock_seguridad: 20, stock_maximo: 200 };

test('en el punto de reorden exacto se pide hasta el máximo', () => {
  assert.deepEqual(calcularReorden({ ...base, stock: 50 }),
    { punto_reorden: 50, debe_pedir: true, cantidad_a_pedir: 150 });
});
test('una unidad por encima del punto no se pide', () => {
  assert.equal(calcularReorden({ ...base, stock: 51 }).cantidad_a_pedir, 0);
});
test('sin stock se pide el máximo completo', () => {
  assert.equal(calcularReorden({ ...base, stock: 0 }).cantidad_a_pedir, 200);
});
