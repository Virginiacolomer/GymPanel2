import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EjercicioRealizado } from '../domain/ejercicio-realizado.vo';
import { FechaSesion } from '../domain/fecha-sesion.vo';
import { SesionEntrenamiento } from '../domain/sesion-entrenamiento';
import { SesionRepository } from '../domain/sesion.repository';
import { SesionEjercicioRealizadoOrmEntity } from './sesion-ejercicio-realizado.orm-entity';
import { SesionEntrenamientoOrmEntity } from './sesion-entrenamiento.orm-entity';

@Injectable()
export class TypeOrmSesionRepository implements SesionRepository {
  constructor(
    @InjectRepository(SesionEntrenamientoOrmEntity)
    private readonly repo: Repository<SesionEntrenamientoOrmEntity>,
  ) {}

  async guardar(sesion: SesionEntrenamiento): Promise<SesionEntrenamiento> {
    const entidad = new SesionEntrenamientoOrmEntity();
    entidad.clienteId = sesion.clienteId;
    entidad.planId = sesion.planId;
    entidad.numeroDia = sesion.numeroDia;
    entidad.fecha = sesion.fecha.valor;
    entidad.ejercicios = sesion.ejerciciosRealizados.map((item) => {
      const detalle = new SesionEjercicioRealizadoOrmEntity();
      detalle.ejercicioId = item.ejercicioId;
      detalle.series = item.series.valor;
      detalle.repeticiones = item.repeticiones.valor;
      detalle.cargaKg = item.carga === null ? null : item.carga.kg.toFixed(2);
      return detalle;
    });

    const guardada = await this.repo.save(entidad);
    return this.aDominio(guardada);
  }

  private aDominio(entidad: SesionEntrenamientoOrmEntity): SesionEntrenamiento {
    return SesionEntrenamiento.reconstituir({
      id: Number(entidad.id),
      clienteId: Number(entidad.clienteId),
      planId: Number(entidad.planId),
      numeroDia: Number(entidad.numeroDia),
      fecha: FechaSesion.reconstituir(entidad.fecha),
      ejerciciosRealizados: (entidad.ejercicios ?? []).map((item) =>
        EjercicioRealizado.crear({
          ejercicioId: Number(item.ejercicioId),
          series: Number(item.series),
          repeticiones: Number(item.repeticiones),
          cargaKg: item.cargaKg === null ? null : Number(item.cargaKg),
        }),
      ),
    });
  }
}
