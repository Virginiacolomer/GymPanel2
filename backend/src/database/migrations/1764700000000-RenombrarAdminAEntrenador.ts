import { MigrationInterface, QueryRunner } from 'typeorm';

// HU-005 / DT-07 / DT-12: alinea el rol ADMIN del codigo con el lenguaje
// ubicuo ENTRENADOR. Renombrar el valor en el enum de PostgreSQL actualiza
// automaticamente las filas existentes sin perdida de datos.
export class RenombrarAdminAEntrenador1764700000000 implements MigrationInterface {
  name = 'RenombrarAdminAEntrenador1764700000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1
          FROM pg_enum e
          JOIN pg_type t ON e.enumtypid = t.oid
          JOIN pg_namespace n ON t.typnamespace = n.oid
          WHERE n.nspname = 'public'
            AND t.typname = 'user_role_enum'
            AND e.enumlabel = 'ADMIN'
        ) THEN
          ALTER TYPE "public"."user_role_enum" RENAME VALUE 'ADMIN' TO 'ENTRENADOR';
        END IF;
      END $$;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1
          FROM pg_enum e
          JOIN pg_type t ON e.enumtypid = t.oid
          JOIN pg_namespace n ON t.typnamespace = n.oid
          WHERE n.nspname = 'public'
            AND t.typname = 'user_role_enum'
            AND e.enumlabel = 'ENTRENADOR'
        ) THEN
          ALTER TYPE "public"."user_role_enum" RENAME VALUE 'ENTRENADOR' TO 'ADMIN';
        END IF;
      END $$;
    `);
  }
}
