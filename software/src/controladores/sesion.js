import { COOKIE, leerToken } from '../middlewares/seguridad.js';

export function crearControladorSesion(autenticacion, horasSesion) {
  const opciones = { httpOnly: true, sameSite: 'strict', path: '/' };
  return {
    ingresar(req, res) {
      const { token, usuario } = autenticacion.ingresar(req.body?.usuario, req.body?.clave);
      res.cookie(COOKIE, token, { ...opciones, maxAge: horasSesion * 3600_000 }).json(usuario);
    },
    actual: (req, res) => res.json(req.usuario),
    salir(req, res) {
      autenticacion.salir(leerToken(req));
      res.clearCookie(COOKIE, opciones).status(204).end();
    },
  };
}
