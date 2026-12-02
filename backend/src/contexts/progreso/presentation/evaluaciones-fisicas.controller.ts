import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  AuthenticatedRequest,
  JwtAuthGuard,
  MensajeSinPermiso,
  Roles,
  RolesGuard,
} from '../../auth';
import { UserRole } from '../../usuarios';
import { ConsultarEvolucionFisica } from '../application/consultar-evolucion-fisica';
import { RegistrarEvaluacionFisica } from '../application/registrar-evaluacion-fisica';
import {
  aRespuestaDeEvaluacion,
  aRespuestaDeEvolucion,
} from './evaluacion-respuesta';
import { RegistrarEvaluacionDto } from './registrar-evaluacion.dto';

// Endpoints de CU11 (HU-011: Evolucion fisica opcional y 100% privada del cliente).
// JwtAuthGuard bloquea 401 sin sesion y 403 si el cliente esta en estado BAJA o CREADO (R8).
@Controller('clientes')
export class EvaluacionesFisicasController {
  constructor(
    private readonly registrarEvaluacion: RegistrarEvaluacionFisica,
    private readonly consultarEvolucion: ConsultarEvolucionFisica,
  ) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CLIENTE)
  @MensajeSinPermiso(
    'Las evaluaciones físicas son privadas y solo puede registrarlas el propio cliente.',
  )
  @Post(':clienteId/evaluaciones')
  async registrar(
    @Req() req: AuthenticatedRequest,
    @Param('clienteId', ParseIntPipe) clienteId: number,
    @Body() dto: RegistrarEvaluacionDto,
  ) {
    const evaluacion = await this.registrarEvaluacion.ejecutar({
      clienteIdAutenticado: req.user.sub,
      clienteIdSolicitado: clienteId,
      pesoCorporalKg: dto.peso_corporal_kg,
      cinturaCm: dto.cintura_cm ?? null,
      masaMagraKg: dto.masa_magra_kg ?? null,
      notas: dto.notas ?? null,
    });

    return aRespuestaDeEvaluacion(evaluacion);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CLIENTE)
  @MensajeSinPermiso(
    'Las evaluaciones físicas son privadas y solo puede consultarlas el propio cliente.',
  )
  @Get(':clienteId/evaluaciones')
  async consultar(
    @Req() req: AuthenticatedRequest,
    @Param('clienteId', ParseIntPipe) clienteId: number,
  ) {
    const evolucion = await this.consultarEvolucion.ejecutar({
      clienteIdAutenticado: req.user.sub,
      clienteIdSolicitado: clienteId,
    });

    return aRespuestaDeEvolucion(evolucion);
  }
}
