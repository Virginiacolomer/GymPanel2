import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthGuardsModule } from '../auth';
import { UsuariosModule } from '../usuarios';
import { EjerciciosModule } from '../ejercicios';
import { PLAN_ENTRENAMIENTO_REPOSITORY } from './domain/plan-entrenamiento.repository';
import { ASIGNACION_DE_PLAN_REPOSITORY } from './domain/asignacion-de-plan.repository';
import { CLIENTES_DE_PLANES } from './application/puertos/clientes-de-planes';
import { PlanEntrenamientoOrmEntity } from './infrastructure/plan-entrenamiento.orm-entity';
import { AsignacionPlanOrmEntity } from './infrastructure/asignacion-plan.orm-entity';
import { TypeOrmPlanEntrenamientoRepository } from './infrastructure/typeorm-plan-entrenamiento.repository';
import { TypeOrmAsignacionDePlanRepository } from './infrastructure/typeorm-asignacion-de-plan.repository';
import { UsuariosClientesDePlanes } from './infrastructure/usuarios-clientes-de-planes';
import { UNIDAD_DE_TRABAJO_PLANES } from './application/puertos/unidad-de-trabajo-planes';
import { TypeOrmUnidadDeTrabajoPlanes } from './infrastructure/typeorm-unidad-de-trabajo-planes';
import { CrearPlan } from './application/crear-plan';
import { ListarPlanesPredeterminados } from './application/listar-planes-predeterminados';
import { ConsultarPlan } from './application/consultar-plan';
import { EditarPlan } from './application/editar-plan';
import { EliminarPlan } from './application/eliminar-plan';
import { AsignarPlan } from './application/asignar-plan';
import { EditarPlanDeUsuario } from './application/editar-plan-de-usuario';
import { ConsultarPlanDeUsuario } from './application/consultar-plan-de-usuario';
import { CrearYAsignarPlan } from './application/crear-y-asignar-plan';
import { ConsultarPlanVigente } from './application/consultar-plan-vigente';
import { PLANES_QUERY } from './application/puertos/planes.query';
import { PlanEntrenamientoController } from './presentation/plan-entrenamiento.controller';
import { PlanesController } from './presentation/planes.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      PlanEntrenamientoOrmEntity,
      AsignacionPlanOrmEntity,
    ]),
    AuthGuardsModule,
    UsuariosModule,
    EjerciciosModule,
  ],
  controllers: [PlanEntrenamientoController, PlanesController],
  providers: [
    {
      provide: PLAN_ENTRENAMIENTO_REPOSITORY,
      useClass: TypeOrmPlanEntrenamientoRepository,
    },
    {
      provide: ASIGNACION_DE_PLAN_REPOSITORY,
      useClass: TypeOrmAsignacionDePlanRepository,
    },
    {
      provide: CLIENTES_DE_PLANES,
      useClass: UsuariosClientesDePlanes,
    },
    {
      provide: UNIDAD_DE_TRABAJO_PLANES,
      useClass: TypeOrmUnidadDeTrabajoPlanes,
    },
    CrearPlan,
    ListarPlanesPredeterminados,
    ConsultarPlan,
    EditarPlan,
    EliminarPlan,
    AsignarPlan,
    EditarPlanDeUsuario,
    ConsultarPlanDeUsuario,
    CrearYAsignarPlan,
    { provide: PLANES_QUERY, useClass: ConsultarPlanVigente },
  ],
  // Puerto para otros contextos (Sesiones, CU8).
  exports: [PLANES_QUERY],
})
export class PlanesModule {}
