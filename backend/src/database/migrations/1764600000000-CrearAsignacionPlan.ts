import { MigrationInterface, QueryRunner } from 'typeorm';

// CU6 / R10 / E16: historial de planes de cada cliente con estado VIGENTE o
// REEMPLAZADO (decision del equipo: se mantienen las plantillas y la asignacion
// pasa a una tabla propia de Planes, AGENTS.md 16.6).
//
// - Un solo VIGENTE por cliente, garantizado por un indice unico parcial.
// - Si se borra el usuario, se borra su historial (CASCADE). Un plan que es
//   historial de alguien no se puede borrar (RESTRICT).
// - Los planes asignados hoy (user.plan_entrenamiento_id) pasan como VIGENTE.
//   La columna vieja se mantiene por compatibilidad (DT-13).
export class CrearAsignacionPlan1764600000000 implements MigrationInterface {
  name = 'CrearAsignacionPlan1764600000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "public"."asignacion_plan" (
        "id" BIGSERIAL NOT NULL,
        "cliente_id" integer NOT NULL,
        "plan_id" bigint NOT NULL,
        "estado" character varying(20) NOT NULL DEFAULT 'VIGENTE',
        "desde" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "hasta" TIMESTAMP WITH TIME ZONE,
        CONSTRAINT "CHK_asignacion_plan_estado" CHECK ("estado" IN ('VIGENTE', 'REEMPLAZADO')),
        CONSTRAINT "PK_asignacion_plan" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_asignacion_plan_vigente_por_cliente" ON "public"."asignacion_plan" ("cliente_id") WHERE "estado" = 'VIGENTE'`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_asignacion_plan_plan_id" ON "public"."asignacion_plan" ("plan_id")`,
    );
    await queryRunner.query(`
      ALTER TABLE "public"."asignacion_plan"
        ADD CONSTRAINT "FK_asignacion_plan_cliente" FOREIGN KEY ("cliente_id")
        REFERENCES "public"."user"("id") ON DELETE CASCADE ON UPDATE NO ACTION
    `);
    await queryRunner.query(`
      ALTER TABLE "public"."asignacion_plan"
        ADD CONSTRAINT "FK_asignacion_plan_plan" FOREIGN KEY ("plan_id")
        REFERENCES "public"."plan_entrenamiento"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
    `);
    await queryRunner.query(`
      INSERT INTO "public"."asignacion_plan" ("cliente_id", "plan_id", "estado", "desde")
      SELECT "id", "plan_entrenamiento_id", 'VIGENTE', now()
      FROM "public"."user"
      WHERE "plan_entrenamiento_id" IS NOT NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "public"."asignacion_plan"`);
  }
}
