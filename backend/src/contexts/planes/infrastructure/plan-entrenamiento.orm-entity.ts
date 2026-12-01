import { Entity, Column, PrimaryGeneratedColumn } from 'typeorm';

export interface PrescripcionGuardada {
  series: number;
  repeticiones: number;
  carga_kg: number | null;
}

export type PrescripcionesGuardadas =
  Array<Array<PrescripcionGuardada | null> | null>;

// No declara la relacion inversa con User: la clave foranea la define
// User.planEntrenamiento (contexto Usuarios), y las asignaciones viven en
// asignacion_plan (AsignacionPlanOrmEntity). Sacarla no cambia el esquema.
@Entity({ name: 'plan_entrenamiento', schema: 'public' })
export class PlanEntrenamientoOrmEntity {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id!: number;

  @Column()
  nombre!: string;

  @Column({ type: 'varchar', nullable: true })
  descripcion!: string | null;

  @Column({ type: 'varchar', length: 20, default: 'predeterminado' })
  tipo!: 'predeterminado' | 'editado';

  @Column({ name: 'cantidad_dias', type: 'smallint', default: 7 })
  cantidadDias!: number;

  @Column({
    name: 'ejercicios',
    type: 'jsonb',
    default: () => "'[null,null,null,null,null,null,null]'::jsonb",
  })
  ejercicios!: Array<number[] | null>;

  @Column({
    name: 'repeticiones',
    type: 'jsonb',
    default: () => "'[null,null,null,null,null,null,null]'::jsonb",
  })
  repeticiones!: Array<string[] | null>;

  // Alineado con ejercicios. null en una posicion: texto de repeticiones que
  // no se pudo interpretar (planes anteriores a CU6).
  @Column({ name: 'prescripciones', type: 'jsonb', nullable: true })
  prescripciones!: PrescripcionesGuardadas | null;

  @Column({
    name: 'descripciones_dias',
    type: 'jsonb',
    nullable: true,
    default: () => "'[null,null,null,null,null,null,null]'::jsonb",
  })
  descripcionesDias!: Array<string | null> | null;
}
