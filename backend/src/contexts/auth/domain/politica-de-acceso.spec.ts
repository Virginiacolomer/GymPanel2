import { UserStatus } from '../../usuarios/contrato';
import {
  CuentaDadaDeBajaError,
  CuentaNoActivaError,
  UsuarioDelTokenInexistenteError,
} from './errores-autenticacion';
import {
  asegurarQuePuedeIniciarSesion,
  asegurarQuePuedeOperar,
} from './politica-de-acceso';

describe('politica de acceso', () => {
  describe('iniciar sesion', () => {
    it('un usuario activo puede iniciar sesion', () => {
      expect(() =>
        asegurarQuePuedeIniciarSesion(UserStatus.ACTIVO),
      ).not.toThrow();
    });

    it('un usuario creado no puede iniciar sesion (R9)', () => {
      expect(() => asegurarQuePuedeIniciarSesion(UserStatus.CREADO)).toThrow(
        CuentaNoActivaError,
      );
    });

    it('un cliente dado de baja no puede iniciar sesion (R8)', () => {
      expect(() => asegurarQuePuedeIniciarSesion(UserStatus.BAJA)).toThrow(
        CuentaDadaDeBajaError,
      );
    });
  });

  describe('operar con una sesion ya iniciada', () => {
    it('un usuario activo puede operar', () => {
      expect(() => asegurarQuePuedeOperar(UserStatus.ACTIVO)).not.toThrow();
    });

    it('un cliente dado de baja con el token vigente queda bloqueado (R8, E11)', () => {
      expect(() => asegurarQuePuedeOperar(UserStatus.BAJA)).toThrow(
        CuentaDadaDeBajaError,
      );
    });

    it('un cliente todavia no activado no puede operar (E18)', () => {
      expect(() => asegurarQuePuedeOperar(UserStatus.CREADO)).toThrow(
        CuentaNoActivaError,
      );
    });

    it('si el usuario del token ya no existe, se rechaza como no autenticado', () => {
      expect(() => asegurarQuePuedeOperar(null)).toThrow(
        UsuarioDelTokenInexistenteError,
      );
    });
  });
});
