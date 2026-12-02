import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  HistorialSesionesQuery,
  SesionHistorialLectura,
} from '../domain/historial-sesiones.query';
import { RangoFechas } from '../domain/rango-fechas.vo';
import { SesionEntrenamientoOrmEntity } from './sesion-entrenamiento.orm-entity';

// Implementacion TypeORM del modelo de lectura de CU9.
// Aprovecha el indice compuesto IDX_sesion_entrenamiento_cliente_fecha.
@Injectable()
export class TypeOrmHistorialSesionesQuery implements HistorialSesionesQuery {
  constructor(
    @InjectRepository(SesionEntrenamientoOrmEntity)
    private readonly repo: Repository<SesionEntrenamientoOrmEntity>,
  ) {}

  async listarPorCliente(
    clienteId: number,
    rango: RangoFechas,
  ): Promise<SesionHistorialLectura[]> {
    const qb = this.repo
      .createQueryBuilder('sesion')
      .leftJoinAndSelect('sesion.ejercicios', 'ejercicio')
      .where('sesion.clienteId = :clienteId', { clienteId });

    if (rango.desde) {
      qb.andWhere('sesion.fecha >= :desde', { desde: rango.desde });
    }

    if (rango.hasta) {
      qb.andWhere('sesion.fecha <= :hasta', { hasta: rango.hasta });
    }

    const filas = await qb
      .orderBy('sesion.fecha', 'DESC')
      .addOrderBy('sesion.id', 'DESC')
      .addOrderBy('ejercicio.id', 'ASC')
      .getMany();

    return filas.map((entidad) => ({
      id: Number(entidad.id),
      clienteId: Number(entidad.clienteId),
      planId: Number(entidad.planId),
      numeroDia: Number(entidad.numeroDia),
      fecha: entidad.fecha,
      ejercicios: (entidad.ejercicios ?? []).map((item) => ({
        ejercicioId: Number(item.ejercicioId),
        series: Number(item.series),
        repeticiones: Number(item.repeticiones),
        cargaKg: item.cargaKg === null ? null : Number(item.cargaKg),
      })),
    }));
  }
}
