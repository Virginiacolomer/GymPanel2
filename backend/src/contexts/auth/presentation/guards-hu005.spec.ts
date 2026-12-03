import {
  ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { ModuleRef, Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { UserRole } from '../../usuarios/contrato';
import { JwtAuthGuard } from './jwt-auth.guard';
import { RolesGuard } from './roles.guard';

function crearContextoHttp(request: Record<string, unknown>): ExecutionContext {
  return {
    getHandler: () => (() => undefined) as unknown,
    getClass: () => class {},
    switchToHttp: () => ({
      getRequest: () => request,
    }),
  } as unknown as ExecutionContext;
}

describe('HU-005: Autorización y autenticación para alta de entrenador', () => {
  describe('Escenario 2: Rechazo por falta de permisos de rol (RolesGuard)', () => {
    it('permite el paso cuando el usuario autenticado posee el rol requerido', () => {
      const reflector = {
        getAllAndOverride: jest.fn().mockReturnValue([UserRole.ENTRENADOR]),
      } as unknown as Reflector;
      const guard = new RolesGuard(reflector);
      const ctx = crearContextoHttp({ user: { role: UserRole.ENTRENADOR } });

      expect(guard.canActivate(ctx)).toBe(true);
    });

    it('rechaza con 403 (ForbiddenException) cuando un CLIENTE intenta registrar un entrenador', () => {
      const reflector = {
        getAllAndOverride: jest.fn().mockReturnValue([UserRole.ENTRENADOR]),
      } as unknown as Reflector;
      const guard = new RolesGuard(reflector);
      const ctx = crearContextoHttp({ user: { role: UserRole.CLIENTE } });

      expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
    });
  });

  describe('Escenario 3: Rechazo por usuario no autenticado E15 (JwtAuthGuard)', () => {
    const moduleRefStub = {} as ModuleRef;

    it('rechaza con 401 (UnauthorizedException) cuando no se envía token', async () => {
      const jwtService = {
        verifyAsync: jest.fn(),
      } as unknown as JwtService;
      const guard = new JwtAuthGuard(jwtService, moduleRefStub);
      const ctx = crearContextoHttp({ headers: {} });

      await expect(guard.canActivate(ctx)).rejects.toBeInstanceOf(
        UnauthorizedException,
      );
    });

    it('rechaza con 401 (UnauthorizedException) cuando el token es inválido o expirado', async () => {
      const jwtService = {
        verifyAsync: jest.fn().mockRejectedValue(new Error('invalid token')),
      } as unknown as JwtService;
      const guard = new JwtAuthGuard(jwtService, moduleRefStub);
      const ctx = crearContextoHttp({
        headers: { authorization: 'Bearer token-invalido' },
      });

      await expect(guard.canActivate(ctx)).rejects.toBeInstanceOf(
        UnauthorizedException,
      );
    });
  });
});
