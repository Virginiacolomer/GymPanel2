import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { PlanEntrenamientoOrmEntity } from '../../planes';
import { User } from '../../usuarios';
import { SesionEjercicioRealizadoOrmEntity } from './sesion-ejercicio-realizado.orm-entity';

// Cabecera inmutable de una sesion de entrenamiento (CU8 / CU9).
@Entity({ name: 'sesion_entrenamiento', schema: 'public' })
@Index('IDX_sesion_entrenamiento_cliente_fecha', ['clienteId', 'fecha'])
export class SesionEntrenamientoOrmEntity {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id!: number;

  @Column({ name: 'cliente_id', type: 'int' })
  clienteId!: number;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({
    name: 'cliente_id',
    foreignKeyConstraintName: 'FK_sesion_entrenamiento_cliente',
  })
  cliente?: User;

  @Column({ name: 'plan_id', type: 'bigint' })
  planId!: number;

  @ManyToOne(() => PlanEntrenamientoOrmEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({
    name: 'plan_id',
    foreignKeyConstraintName: 'FK_sesion_entrenamiento_plan',
  })
  plan?: PlanEntrenamientoOrmEntity;

  @Column({ name: 'numero_dia', type: 'smallint' })
  numeroDia!: number;

  @Column({ type: 'timestamptz' })
  fecha!: Date;

  @Column({
    name: 'created_at',
    type: 'timestamptz',
    default: () => 'now()',
  })
  createdAt!: Date;

  @OneToMany(
    () => SesionEjercicioRealizadoOrmEntity,
    (ejercicio) => ejercicio.sesion,
    { cascade: ['insert'], eager: true },
  )
  ejercicios!: SesionEjercicioRealizadoOrmEntity[];
}
