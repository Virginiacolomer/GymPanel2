import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { EjercicioOrmEntity } from '../../ejercicios';
import { SesionEntrenamientoOrmEntity } from './sesion-entrenamiento.orm-entity';

// Detalle normalizado de ejercicios realizados dentro de una sesion (CU8 / CU9).
@Entity({ name: 'sesion_ejercicio_realizado', schema: 'public' })
export class SesionEjercicioRealizadoOrmEntity {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id!: number;

  @Index('IDX_sesion_ejercicio_sesion_id')
  @Column({ name: 'sesion_id', type: 'bigint' })
  sesionId!: number;

  @ManyToOne(
    () => SesionEntrenamientoOrmEntity,
    (sesion) => sesion.ejercicios,
    { onDelete: 'CASCADE' },
  )
  @JoinColumn({
    name: 'sesion_id',
    foreignKeyConstraintName: 'FK_sesion_ejercicio_sesion',
  })
  sesion?: SesionEntrenamientoOrmEntity;

  @Index('IDX_sesion_ejercicio_ejercicio_id')
  @Column({ name: 'ejercicio_id', type: 'int' })
  ejercicioId!: number;

  @ManyToOne(() => EjercicioOrmEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({
    name: 'ejercicio_id',
    foreignKeyConstraintName: 'FK_sesion_ejercicio_ejercicio',
  })
  ejercicio?: EjercicioOrmEntity;

  @Column({ type: 'smallint' })
  series!: number;

  @Column({ type: 'smallint' })
  repeticiones!: number;

  @Column({
    name: 'carga_kg',
    type: 'numeric',
    precision: 6,
    scale: 2,
    nullable: true,
  })
  cargaKg!: string | null;
}
