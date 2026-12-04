import { MigrationInterface, QueryRunner } from 'typeorm';

// Tablas normalizadas del contexto Sesiones (CU8 - Registrar Sesion de
// Entrenamiento y soporte para CU9 - Historial de Sesiones).
export class CrearTablasSesiones1764800000000 implements MigrationInterface {
  name = 'CrearTablasSesiones1764800000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "public"."sesion_entrenamiento" (
        "id" BIGSERIAL NOT NULL,
        "cliente_id" integer NOT NULL,
        "plan_id" bigint NOT NULL,
        "numero_dia" smallint NOT NULL,
        "fecha" TIMESTAMP WITH TIME ZONE NOT NULL,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_sesion_entrenamiento" PRIMARY KEY ("id"),
        CONSTRAINT "FK_sesion_entrenamiento_cliente"
          FOREIGN KEY ("cliente_id") REFERENCES "public"."user"("id")
          ON DELETE CASCADE ON UPDATE NO ACTION,
        CONSTRAINT "FK_sesion_entrenamiento_plan"
          FOREIGN KEY ("plan_id") REFERENCES "public"."plan_entrenamiento"("id")
          ON DELETE RESTRICT ON UPDATE NO ACTION
      )
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_sesion_entrenamiento_cliente_fecha"
        ON "public"."sesion_entrenamiento" ("cliente_id", "fecha")
    `);

    await queryRunner.query(`
      CREATE TABLE "public"."sesion_ejercicio_realizado" (
        "id" BIGSERIAL NOT NULL,
        "sesion_id" bigint NOT NULL,
        "ejercicio_id" integer NOT NULL,
        "series" smallint NOT NULL,
        "repeticiones" smallint NOT NULL,
        "carga_kg" numeric(6,2),
        CONSTRAINT "PK_sesion_ejercicio_realizado" PRIMARY KEY ("id"),
        CONSTRAINT "FK_sesion_ejercicio_sesion"
          FOREIGN KEY ("sesion_id") REFERENCES "public"."sesion_entrenamiento"("id")
          ON DELETE CASCADE ON UPDATE NO ACTION,
        CONSTRAINT "FK_sesion_ejercicio_ejercicio"
          FOREIGN KEY ("ejercicio_id") REFERENCES "public"."ejercicio"("id")
          ON DELETE RESTRICT ON UPDATE NO ACTION
      )
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_sesion_ejercicio_sesion_id"
        ON "public"."sesion_ejercicio_realizado" ("sesion_id")
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_sesion_ejercicio_ejercicio_id"
        ON "public"."sesion_ejercicio_realizado" ("ejercicio_id")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP INDEX "public"."IDX_sesion_ejercicio_ejercicio_id"
    `);
    await queryRunner.query(`
      DROP INDEX "public"."IDX_sesion_ejercicio_sesion_id"
    `);
    await queryRunner.query(`
      DROP TABLE "public"."sesion_ejercicio_realizado"
    `);
    await queryRunner.query(`
      DROP INDEX "public"."IDX_sesion_entrenamiento_cliente_fecha"
    `);
    await queryRunner.query(`
      DROP TABLE "public"."sesion_entrenamiento"
    `);
  }
}
