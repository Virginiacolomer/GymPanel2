import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthGuardsModule } from '../auth';
import { ConsultarEvolucionFisica } from './application/consultar-evolucion-fisica';
import { RegistrarEvaluacionFisica } from './application/registrar-evaluacion-fisica';
import { EVALUACION_FISICA_REPOSITORY } from './domain/evaluacion-fisica.repository';
import { EvaluacionFisicaOrmEntity } from './infrastructure/evaluacion-fisica.orm-entity';
import { TypeOrmEvaluacionFisicaRepository } from './infrastructure/typeorm-evaluacion-fisica.repository';
import { EvaluacionesFisicasController } from './presentation/evaluaciones-fisicas.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([EvaluacionFisicaOrmEntity]),
    AuthGuardsModule,
  ],
  controllers: [EvaluacionesFisicasController],
  providers: [
    {
      provide: EVALUACION_FISICA_REPOSITORY,
      useClass: TypeOrmEvaluacionFisicaRepository,
    },
    RegistrarEvaluacionFisica,
    ConsultarEvolucionFisica,
  ],
  exports: [TypeOrmModule, EVALUACION_FISICA_REPOSITORY],
})
export class ProgresoModule {}
