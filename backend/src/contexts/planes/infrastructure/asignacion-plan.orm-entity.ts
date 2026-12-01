import {
  Check,
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { User } from '../../usuarios';
import { PlanEntrenamientoOrmEntity } from './plan-entrenamiento.orm-entity';
import type { EstadoAsignacion } from '../domain/asignacion-de-plan';

// Historial de planes de cada cliente (migracion CrearAsignacionPlan). El
// indice unico parcial garantiza en la base que haya un solo VIGENTE por
// cliente (R10), aunque dos asignaciones lleguen al mismo tiempo.
@Entity({ name: 'asignacion_plan', schema: 'public' })
@Check('CHK_asignacion_plan_estado', `"estado" IN ('VIGENTE', 'REEMPLAZADO')`)
@Index('UQ_asignacion_plan_vigente_por_cliente', ['clienteId'], {
  unique: true,
  where: `"estado" = 'VIGENTE'`,
})
export class AsignacionPlanOrmEntity {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id!: number;

  @Column({ name: 'cliente_id', type: 'int' })
  clienteId!: number;

  // Si se elimina el usuario, su historial de planes se va con el.
  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({
    name: 'cliente_id',
    foreignKeyConstraintName: 'FK_asignacion_plan_cliente',
  })
  cliente?: User;

  @Index('IDX_asignacion_plan_plan_id')
  @Column({ name: 'plan_id', type: 'bigint' })
  planId!: number;

  // Un plan que es historial de alguien no se puede borrar.
  @ManyToOne(() => PlanEntrenamientoOrmEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({
    name: 'plan_id',
    foreignKeyConstraintName: 'FK_asignacion_plan_plan',
  })
  plan?: PlanEntrenamientoOrmEntity;

  @Column({ type: 'varchar', length: 20, default: 'VIGENTE' })
  estado!: EstadoAsignacion;

  @Column({ type: 'timestamptz', default: () => 'now()' })
  desde!: Date;

  @Column({ type: 'timestamptz', nullable: true })
  hasta!: Date | null;
}
