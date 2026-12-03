import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { UserRole } from '../../usuarios';
import { JwtAuthGuard, MensajeSinPermiso, Roles, RolesGuard } from '../../auth';
import { CrearYAsignarPlan } from '../application/crear-y-asignar-plan';
import { CrearPlanDto } from './crear-plan.dto';
import { aRespuestaDePlanDeCliente } from './plan-de-cliente-respuesta';

// Rutas de CU6 con el contrato del Paso 11 (snake_case), sin el prefijo /api:
// el prefijo global lo decide la seccion 1 para todo el backend. Las rutas
// viejas de /plan-entrenamiento siguen hasta que el front migre.
@Controller('planes')
export class PlanesController {
  constructor(private readonly crearYAsignarPlan: CrearYAsignarPlan) {}

  // R3 / E7: solo el entrenador crea y asigna planes. Hoy el rol se llama
  // ADMIN (DT-07); un cliente recibe 403.
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ENTRENADOR)
  @MensajeSinPermiso('No tenés permiso para crear planes.')
  @Post()
  async crear(@Body() dto: CrearPlanDto) {
    const resultado = await this.crearYAsignarPlan.ejecutar({
      clienteId: dto.cliente_id,
      nombre: dto.nombre,
      descripcion: dto.descripcion,
      dias: dto.dias.map((dia) => ({
        numeroDia: dia.numero_dia,
        ejercicios: dia.ejercicios.map((ejercicio) => ({
          ejercicioId: ejercicio.ejercicio_id,
          series: ejercicio.series,
          repeticiones: ejercicio.repeticiones,
          cargaKg: ejercicio.carga_kg ?? null,
        })),
      })),
    });
    return aRespuestaDePlanDeCliente(resultado);
  }
}
