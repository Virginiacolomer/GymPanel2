import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ModuleRef } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';
import { USUARIOS_QUERY, UsuariosQuery } from '../../usuarios/contrato';
import { asegurarQuePuedeOperar } from '../domain/politica-de-acceso';
import { JwtPayload } from './jwt-payload.interface';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly moduleRef: ModuleRef,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context
      .switchToHttp()
      .getRequest<Request & { user?: JwtPayload }>();
    const authorizationHeader = request.headers.authorization;

    if (!authorizationHeader?.startsWith('Bearer ')) {
      throw new UnauthorizedException('Token no provisto.');
    }

    const token = authorizationHeader.slice('Bearer '.length).trim();

    let payload: JwtPayload;
    try {
      payload = await this.jwtService.verifyAsync<JwtPayload>(token);
    } catch {
      throw new UnauthorizedException('Token invalido o expirado.');
    }

    // R8: el token solo prueba quien es; si sigue habilitado se mira en cada
    // request, para que la baja de un cliente corte su sesion enseguida.
    const estado = await this.usuarios().buscarEstadoPorId(payload.sub);
    asegurarQuePuedeOperar(estado);

    request.user = payload;
    return true;
  }

  // UsuariosQuery lo provee UsuariosModule, que a su vez importa
  // AuthGuardsModule: se resuelve en tiempo de ejecucion (strict: false) para
  // no crear una dependencia circular entre modulos.
  private usuarios(): UsuariosQuery {
    return this.moduleRef.get<UsuariosQuery>(USUARIOS_QUERY, {
      strict: false,
    });
  }
}
