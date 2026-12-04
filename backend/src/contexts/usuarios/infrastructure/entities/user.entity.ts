import { PlanEntrenamientoOrmEntity } from '../../../planes/persistencia';
import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
  Index,
  Check,
} from 'typeorm';
import { UserRole } from '../../domain/value-objects/rol.vo';
import { UserStatus } from '../../domain/value-objects/estado-usuario.vo';

@Entity({ name: 'user', schema: 'public' })
// El email es unico en todo el sistema (restriccion, no regla de negocio).
@Index('uq_user_email', ['email'], { unique: true })
@Check('CHK_user_dias_semana', `"dias_semana" IN (3, 5)`)
export class User {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column()
  nombre!: string;

  @Column()
  apellido!: string;

  @Column()
  dni!: string;

  @Column()
  email!: string;

  @Column({ name: 'password_hash' })
  password_hash!: string;

  @Column({
    type: 'enum',
    enum: UserRole,
    default: UserRole.CLIENTE,
  })
  role!: UserRole;

  @Column({ type: 'varchar', length: 20, default: UserStatus.CREADO })
  estado!: UserStatus;

  // Dias por semana del cliente (R5: 3 o 5). null en los registrados antes
  // de CU4 y en entrenadores.
  @Column({ name: 'dias_semana', type: 'smallint', nullable: true })
  diasSemana!: number | null;

  @Column({ name: 'plan_entrenamiento_id', type: 'int', nullable: true })
  planEntrenamientoId!: number | null;

  @ManyToOne(() => PlanEntrenamientoOrmEntity, { nullable: true })
  @JoinColumn({ name: 'plan_entrenamiento_id' })
  planEntrenamiento!: PlanEntrenamientoOrmEntity | null;
}
