import { MigrationInterface, QueryRunner } from 'typeorm';

// CU1 / CU2: descripcion del ejercicio en el catalogo.
// Nullable para no romper ejercicios ya existentes en la base.
export class AgregarDescripcionEjercicio1796164042885 implements MigrationInterface {
  name = 'AgregarDescripcionEjercicio1796164042885';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "public"."ejercicio" ADD "descripcion" text`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "public"."ejercicio" DROP COLUMN "descripcion"`,
    );
  }
}
