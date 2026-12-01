import { MigrationInterface, QueryRunner } from 'typeorm';

// Ciclo de estado del cliente (CU3, R8, R9): el estado "inactivo" pasa a
// llamarse "baja", como en el lenguaje ubicuo del analisis (CREADO, ACTIVO,
// BAJA). La columna user.estado es varchar, asi que solo se actualizan datos.
export class RenombrarInactivoABaja1764500000000 implements MigrationInterface {
  name = 'RenombrarInactivoABaja1764500000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `UPDATE "user" SET "estado" = 'baja' WHERE LOWER(TRIM("estado")) = 'inactivo'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `UPDATE "user" SET "estado" = 'inactivo' WHERE "estado" = 'baja'`,
    );
  }
}
