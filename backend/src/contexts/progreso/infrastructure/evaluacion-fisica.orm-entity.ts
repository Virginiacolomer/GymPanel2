import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { User } from '../../usuarios';

// Persistencia de evaluaciones fisicas opcionales del cliente (CU11 / HU-011).
@Entity({ name: 'evaluacion_fisica', schema: 'public' })
@Index('IDX_evaluacion_fisica_cliente_fecha', ['clienteId', 'fecha'])
export class EvaluacionFisicaOrmEntity {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id!: number;

  @Column({ name: 'cliente_id', type: 'int' })
  clienteId!: number;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({
    name: 'cliente_id',
    foreignKeyConstraintName: 'FK_evaluacion_fisica_cliente',
  })
  cliente?: User;

  @Column({ type: 'timestamptz' })
  fecha!: Date;

  @Column({
    name: 'peso_corporal_kg',
    type: 'numeric',
    precision: 5,
    scale: 1,
  })
  pesoCorporalKg!: string;

  @Column({
    name: 'cintura_cm',
    type: 'numeric',
    precision: 5,
    scale: 1,
    nullable: true,
  })
  cinturaCm!: string | null;

  @Column({
    name: 'masa_magra_kg',
    type: 'numeric',
    precision: 5,
    scale: 1,
    nullable: true,
  })
  masaMagraKg!: string | null;

  @Column({ type: 'text', nullable: true })
  notas!: string | null;

  @Column({
    name: 'created_at',
    type: 'timestamptz',
    default: () => 'now()',
  })
  createdAt!: Date;
}
