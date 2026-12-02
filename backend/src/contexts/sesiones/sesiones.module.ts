import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthGuardsModule } from '../auth';
import { EjerciciosModule } from '../ejercicios';
import { PlanesModule } from '../planes';
import { ConsultarHistorialSesiones } from './application/consultar-historial-sesiones';
import { ConsultarPlanParaSesion } from './application/consultar-plan-para-sesion';
import { RegistrarSesion } from './application/registrar-sesion';
import { HISTORIAL_SESIONES_QUERY } from './domain/historial-sesiones.query';
import { SESION_REPOSITORY } from './domain/sesion.repository';
import { SesionEjercicioRealizadoOrmEntity } from './infrastructure/sesion-ejercicio-realizado.orm-entity';
import { SesionEntrenamientoOrmEntity } from './infrastructure/sesion-entrenamiento.orm-entity';
import { TypeOrmHistorialSesionesQuery } from './infrastructure/typeorm-historial-sesiones.query';
import { TypeOrmSesionRepository } from './infrastructure/typeorm-sesion.repository';
import { HistorialSesionesController } from './presentation/historial-sesiones.controller';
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
  controllers: [SesionesController, HistorialSesionesController],
  providers: [
    {
      provide: SESION_REPOSITORY,
      useClass: TypeOrmSesionRepository,
    },
    {
      provide: HISTORIAL_SESIONES_QUERY,
      useClass: TypeOrmHistorialSesionesQuery,
    },
    RegistrarSesion,
    ConsultarPlanParaSesion,
    ConsultarHistorialSesiones,
  ],
  exports: [TypeOrmModule, SESION_REPOSITORY],
})
export class SesionesModule {}
