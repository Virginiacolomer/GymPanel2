import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthGuardsModule } from '../auth';
import { EjerciciosModule } from '../ejercicios';
import { PlanesModule } from '../planes';
import { ConsultarPlanParaSesion } from './application/consultar-plan-para-sesion';
import { RegistrarSesion } from './application/registrar-sesion';
import { SESION_REPOSITORY } from './domain/sesion.repository';
import { SesionEjercicioRealizadoOrmEntity } from './infrastructure/sesion-ejercicio-realizado.orm-entity';
import { SesionEntrenamientoOrmEntity } from './infrastructure/sesion-entrenamiento.orm-entity';
import { TypeOrmSesionRepository } from './infrastructure/typeorm-sesion.repository';
import { SesionesController } from './presentation/sesiones.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      SesionEntrenamientoOrmEntity,
      SesionEjercicioRealizadoOrmEntity,
    ]),
    AuthGuardsModule,
    PlanesModule,
    EjerciciosModule,
  ],
  controllers: [SesionesController],
  providers: [
    {
      provide: SESION_REPOSITORY,
      useClass: TypeOrmSesionRepository,
    },
    RegistrarSesion,
    ConsultarPlanParaSesion,
  ],
  exports: [TypeOrmModule, SESION_REPOSITORY],
})
export class SesionesModule {}
