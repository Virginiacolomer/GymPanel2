import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EvaluacionFisica } from '../domain/evaluacion-fisica';
import { EvaluacionFisicaRepository } from '../domain/evaluacion-fisica.repository';
import { EvaluacionFisicaOrmEntity } from './evaluacion-fisica.orm-entity';

@Injectable()
export class TypeOrmEvaluacionFisicaRepository implements EvaluacionFisicaRepository {
  constructor(
    @InjectRepository(EvaluacionFisicaOrmEntity)
    private readonly repo: Repository<EvaluacionFisicaOrmEntity>,
  ) {}

  async guardar(evaluacion: EvaluacionFisica): Promise<EvaluacionFisica> {
    const entidad = new EvaluacionFisicaOrmEntity();
    entidad.clienteId = evaluacion.clienteId;
    entidad.fecha = evaluacion.fecha;
    entidad.pesoCorporalKg = evaluacion.pesoCorporal.kg.toFixed(1);
    entidad.cinturaCm =
      evaluacion.cintura === null ? null : evaluacion.cintura.valor.toFixed(1);
    entidad.masaMagraKg =
      evaluacion.masaMagra === null
        ? null
        : evaluacion.masaMagra.valor.toFixed(1);
    entidad.notas = evaluacion.notas;

    const guardada = await this.repo.save(entidad);
    return this.aDominio(guardada);
  }

  async listarPorCliente(clienteId: number): Promise<EvaluacionFisica[]> {
    const filas = await this.repo
      .createQueryBuilder('ev')
      .where('ev.clienteId = :clienteId', { clienteId })
      .orderBy('ev.fecha', 'ASC')
      .addOrderBy('ev.id', 'ASC')
      .getMany();

    return filas.map((fila) => this.aDominio(fila));
  }

  private aDominio(entidad: EvaluacionFisicaOrmEntity): EvaluacionFisica {
    return EvaluacionFisica.reconstituir({
      id: Number(entidad.id),
      clienteId: Number(entidad.clienteId),
      fecha: entidad.fecha,
      pesoCorporalKg: Number(entidad.pesoCorporalKg),
      cinturaCm: entidad.cinturaCm === null ? null : Number(entidad.cinturaCm),
      masaMagraKg:
        entidad.masaMagraKg === null ? null : Number(entidad.masaMagraKg),
      notas: entidad.notas,
    });
  }
}
