import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PLAN_ENTRENAMIENTO_REPOSITORY } from './domain/plan-entrenamiento.repository';
import { ASIGNACION_DE_PLAN_REPOSITORY } from './domain/asignacion-de-plan.repository';
import { PlanEntrenamientoOrmEntity } from './infrastructure/plan-entrenamiento.orm-entity';
import { AsignacionPlanOrmEntity } from './infrastructure/asignacion-plan.orm-entity';
import { TypeOrmPlanEntrenamientoRepository } from './infrastructure/typeorm-plan-entrenamiento.repository';
import { TypeOrmAsignacionDePlanRepository } from './infrastructure/typeorm-asignacion-de-plan.repository';
import { ConsultarPlanVigente } from './application/consultar-plan-vigente';
import {
  PLANES_QUERY,
  USO_EJERCICIO_EN_PLANES_QUERY,
} from './application/puertos/planes.query';

// Submodulo liviano que expone los puertos de lectura de Planes sin importar
// EjerciciosModule ni UsuariosModule (evita ciclo entre PlanesModule y EjerciciosModule, AGENTS.md 4.8).
@Module({
  imports: [
    TypeOrmModule.forFeature([
      PlanEntrenamientoOrmEntity,
      AsignacionPlanOrmEntity,
    ]),
  ],
  providers: [
    {
      provide: PLAN_ENTRENAMIENTO_REPOSITORY,
      useClass: TypeOrmPlanEntrenamientoRepository,
    },
    {
      provide: ASIGNACION_DE_PLAN_REPOSITORY,
      useClass: TypeOrmAsignacionDePlanRepository,
    },
    ConsultarPlanVigente,
    { provide: PLANES_QUERY, useExisting: ConsultarPlanVigente },
    {
      provide: USO_EJERCICIO_EN_PLANES_QUERY,
      useExisting: ConsultarPlanVigente,
    },
  ],
  exports: [PLANES_QUERY, USO_EJERCICIO_EN_PLANES_QUERY],
})
export class PlanesQueryModule {}
