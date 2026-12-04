import {
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AuthenticatedRequest, JwtAuthGuard } from '../../auth';
import { ConsultarHistorialSesiones } from '../application/consultar-historial-sesiones';
import { ConsultarHistorialQueryDto } from './consultar-historial.query.dto';
import { aRespuestaDeHistorialSesiones } from './sesion-respuesta';

// Contrato Paso 11 / CU9 (HU-009):
// GET /clientes/:clienteId/sesiones?desde=YYYY-MM-DD&hasta=YYYY-MM-DD
// JwtAuthGuard bloquea usuarios sin sesion (401) y clientes dados de baja o
// sin activar (403, CA-009.8). Un entrenador autenticado puede consultar
// cualquier cliente, incluso dado de baja (E9, E12 corregido).
@Controller('clientes')
export class HistorialSesionesController {
  constructor(
    private readonly consultarHistorial: ConsultarHistorialSesiones,
  ) {}

  @UseGuards(JwtAuthGuard)
  @Get(':clienteId/sesiones')
  async listar(
    @Req() req: AuthenticatedRequest,
    @Param('clienteId', ParseIntPipe) clienteId: number,
    @Query() query: ConsultarHistorialQueryDto,
  ) {
    const sesiones = await this.consultarHistorial.ejecutar({
      usuarioIdAutenticado: req.user.sub,
      rolAutenticado: req.user.role,
      clienteIdSolicitado: clienteId,
      desde: query.desde,
      hasta: query.hasta,
    });

    return aRespuestaDeHistorialSesiones(sesiones);
  }
}
