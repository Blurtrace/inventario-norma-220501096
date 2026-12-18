import { ErrorNegocio } from '../errores.js';

export const COOKIE = 'sesion';

export function leerToken(req) {
  const par = (req.headers.cookie ?? '').split(';')
    .map((c) => c.trim().split('=')).find(([nombre]) => nombre === COOKIE);
  return par?.[1];
}

export function cabecerasSeguras(req, res, next) {
  res.set({
    'Content-Security-Policy': "default-src 'self'; frame-ancestors 'none'",
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
  });
  next();
}

// Exige sesión iniciada y deja el usuario en req.usuario.
export const exigirSesion = (autenticacion) => (req, res, next) => {
  req.usuario = autenticacion.usuarioDeSesion(leerToken(req));
  next(req.usuario ? undefined : new ErrorNegocio(401, 'Debes iniciar sesión'));
};

export const exigirRol = (rol) => (req, res, next) =>
  next(req.usuario.rol === rol ? undefined : new ErrorNegocio(403, 'No tienes permiso para esta acción'));
