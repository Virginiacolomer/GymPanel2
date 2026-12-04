import {
  Body,
  Controller,
  Delete,
  Get,
  Patch,
  Post,
  Put,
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
import { ConsultarPlanParaSesion } from '../application/consultar-plan-para-sesion';
import { RegistrarSesion } from '../application/registrar-sesion';
import { SesionInmutableError } from '../domain/errores-sesiones';
import { RegistrarSesionDto } from './registrar-sesion.dto';
import {
  aRespuestaDePlanParaSesion,
  aRespuestaDeSesion,
} from './sesion-respuesta';

// Rutas de CU8 (HU-008): las rutas fijas (plan-vigente) van antes que :id.
@Controller('sesiones')
export class SesionesController {
  constructor(
    private readonly registrarSesion: RegistrarSesion,
    private readonly consultarPlanParaSesion: ConsultarPlanParaSesion,
  ) {}

  // Precarga del plan vigente del cliente autenticado para el formulario CU8.
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CLIENTE)
  @MensajeSinPermiso('Solo los clientes pueden registrar sesiones.')
  @Get('plan-vigente')
  async obtenerPlanVigente(@Req() req: AuthenticatedRequest) {
    const plan = await this.consultarPlanParaSesion.ejecutar(req.user.sub);
    return aRespuestaDePlanParaSesion(plan);
  }

  // R7 / E2 / CA-008.1: solo el cliente activo registra sus propias sesiones.
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CLIENTE)
  @MensajeSinPermiso('Solo los clientes pueden registrar sesiones.')
  @Post()
  async registrar(
    @Req() req: AuthenticatedRequest,
    @Body() dto: RegistrarSesionDto,
  ) {
    const sesion = await this.registrarSesion.ejecutar({
      clienteIdAutenticado: req.user.sub,
      clienteIdSolicitado: dto.cliente_id,
      numeroDia: dto.dia_plan,
      ejercicios: dto.ejercicios.map((item) => ({
        ejercicioId: item.ejercicio_id,
        series: item.series,
        repeticiones: item.repeticiones,
        cargaKg: item.carga_kg ?? null,
      })),
    });

    return aRespuestaDeSesion(sesion);
  }

  // Decision 3A (R7, E10, CA-008.10): las sesiones son inmutables. Cualquier
  // intento de edicion o eliminacion por HTTP responde 403 explicito.
  @UseGuards(JwtAuthGuard)
  @Put(':id')
  rechazarReemplazo(): never {
    throw new SesionInmutableError();
  }

  @UseGuards(JwtAuthGuard)
  @Patch(':id')
  rechazarEdicion(): never {
    throw new SesionInmutableError();
  }

  @UseGuards(JwtAuthGuard)
  @Delete(':id')
  rechazarEliminacion(): never {
    throw new SesionInmutableError();
  }
}
