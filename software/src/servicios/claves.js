import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

// La clave nunca se guarda: se guarda su huella (scrypt) con una sal distinta por usuario.
export function cifrarClave(clave) {
  const sal = randomBytes(16).toString('hex');
  return `${sal}:${scryptSync(clave, sal, 32).toString('hex')}`;
}

export function claveCorrecta(clave, guardada) {
  const [sal, huella] = guardada.split(':');
  return timingSafeEqual(scryptSync(clave, sal, 32), Buffer.from(huella, 'hex'));
}
