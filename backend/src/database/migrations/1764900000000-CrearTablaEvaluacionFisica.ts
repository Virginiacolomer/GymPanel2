import { MigrationInterface, QueryRunner } from 'typeorm';

// Tabla del bounded context Progreso (CU11 / HU-011: Evolucion fisica opcional).
export class CrearTablaEvaluacionFisica1764900000000 implements MigrationInterface {
  name = 'CrearTablaEvaluacionFisica1764900000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "public"."evaluacion_fisica" (
        "id" BIGSERIAL NOT NULL,
        "cliente_id" integer NOT NULL,
        "fecha" TIMESTAMP WITH TIME ZONE NOT NULL,
        "peso_corporal_kg" numeric(5,1) NOT NULL,
        "cintura_cm" numeric(5,1),
        "masa_magra_kg" numeric(5,1),
        "notas" text,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_evaluacion_fisica" PRIMARY KEY ("id"),
        CONSTRAINT "FK_evaluacion_fisica_cliente"
          FOREIGN KEY ("cliente_id") REFERENCES "public"."user"("id")
          ON DELETE CASCADE ON UPDATE NO ACTION
      )
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_evaluacion_fisica_cliente_fecha"
        ON "public"."evaluacion_fisica" ("cliente_id", "fecha")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP INDEX "public"."IDX_evaluacion_fisica_cliente_fecha"
    `);
    await queryRunner.query(`
      DROP TABLE "public"."evaluacion_fisica"
    `);
  }
}
