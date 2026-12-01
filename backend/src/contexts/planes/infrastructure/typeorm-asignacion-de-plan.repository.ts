import { Injectable } from '@nestjs/common';
import { InjectEntityManager } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { User } from '../../usuarios';
import { AsignacionDePlan, Reasignacion } from '../domain/asignacion-de-plan';
import {
  AsignacionDePlanRepository,
  AsignacionesPorPlan,
} from '../domain/asignacion-de-plan.repository';
import { AsignacionPlanOrmEntity } from './asignacion-plan.orm-entity';

// Trabaja con el EntityManager que recibe: inyectado por Nest para las
// lecturas, o el de la transaccion de TypeOrmUnidadDeTrabajoPlanes para los
// cambios (registrar se usa siempre dentro de esa unidad de trabajo).
@Injectable()
export class TypeOrmAsignacionDePlanRepository implements AsignacionDePlanRepository {
  private readonly repo: Repository<AsignacionPlanOrmEntity>;

  constructor(@InjectEntityManager() private readonly manager: EntityManager) {
    this.repo = manager.getRepository(AsignacionPlanOrmEntity);
  }

  async buscarVigente(clienteId: number): Promise<AsignacionDePlan | null> {
    const fila = await this.repo.findOne({
      where: { clienteId, estado: 'VIGENTE' },
    });
    return fila ? this.aDominio(fila) : null;
  }

  async registrar({ nueva, reemplazada }: Reasignacion): Promise<void> {
    if (!nueva) {
      return;
    }

    // Primero el reemplazo: el indice unico no admite dos VIGENTE a la vez.
    if (reemplazada) {
      await this.repo.update(reemplazada.id, {
        estado: reemplazada.estado,
        hasta: reemplazada.hasta,
      });
    }
    await this.repo.insert({
      clienteId: nueva.clienteId,
      planId: nueva.planId,
      estado: nueva.estado,
      desde: nueva.desde,
      hasta: nueva.hasta,
    });
    // Compatibilidad (DT-13): Usuarios y el front todavia leen
    // user.plan_entrenamiento_id. Se mantiene igual al plan vigente.
    await this.manager.update(User, nueva.clienteId, {
      planEntrenamientoId: nueva.planId,
    });
  }

  async contarPorPlan(planId: number): Promise<AsignacionesPorPlan> {
    const [vigentes, reemplazadas] = await Promise.all([
      this.repo.count({ where: { planId, estado: 'VIGENTE' } }),
      this.repo.count({ where: { planId, estado: 'REEMPLAZADO' } }),
    ]);
    return { vigentes, reemplazadas };
  }

  // Las columnas bigint llegan como string.
  private aDominio(fila: AsignacionPlanOrmEntity): AsignacionDePlan {
    return AsignacionDePlan.reconstruir({
      id: Number(fila.id),
      clienteId: fila.clienteId,
      planId: Number(fila.planId),
      estado: fila.estado,
      desde: fila.desde,
      hasta: fila.hasta,
    });
  }
}
