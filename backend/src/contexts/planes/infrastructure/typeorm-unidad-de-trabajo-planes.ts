import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import {
  RepositoriosDePlanes,
  UnidadDeTrabajoPlanes,
} from '../application/puertos/unidad-de-trabajo-planes';
import { TypeOrmPlanEntrenamientoRepository } from './typeorm-plan-entrenamiento.repository';
import { TypeOrmAsignacionDePlanRepository } from './typeorm-asignacion-de-plan.repository';
import { PlanEntrenamientoOrmEntity } from './plan-entrenamiento.orm-entity';

// Espacio de claves del advisory lock para "asignaciones de un cliente", para
// no chocar con otros bloqueos que se agreguen despues.
const CLAVE_ASIGNACIONES_DE_CLIENTE = 6;

// Una transaccion de Postgres con un advisory lock por cliente: dos
// asignaciones simultaneas al mismo cliente esperan su turno en vez de chocar
// contra el indice unico de VIGENTE (que respondia 500). El lock se libera
// solo al terminar la transaccion.
@Injectable()
export class TypeOrmUnidadDeTrabajoPlanes implements UnidadDeTrabajoPlanes {
  constructor(private readonly dataSource: DataSource) {}

  paraCliente<T>(
    clienteId: number,
    trabajo: (repositorios: RepositoriosDePlanes) => Promise<T>,
  ): Promise<T> {
    return this.dataSource.transaction(async (manager) => {
      await manager.query('SELECT pg_advisory_xact_lock($1, $2)', [
        CLAVE_ASIGNACIONES_DE_CLIENTE,
        clienteId,
      ]);
      return trabajo({
        planes: new TypeOrmPlanEntrenamientoRepository(
          manager.getRepository(PlanEntrenamientoOrmEntity),
        ),
        asignaciones: new TypeOrmAsignacionDePlanRepository(manager),
      });
    });
  }
}
