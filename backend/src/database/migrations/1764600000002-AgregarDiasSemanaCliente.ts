import { MigrationInterface, QueryRunner } from 'typeorm';

// CU4 / R5: dias por semana del cliente (3 o 5). Lo usa Planes para R4 (un
// plan no puede tener mas dias que los que el cliente va al gimnasio).
// Nullable: los usuarios ya registrados no tienen el dato (DT-16).
export class AgregarDiasSemanaCliente1764600000002 implements MigrationInterface {
  name = 'AgregarDiasSemanaCliente1764600000002';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "public"."user" ADD "dias_semana" smallint`,
    );
    await queryRunner.query(
      `ALTER TABLE "public"."user" ADD CONSTRAINT "CHK_user_dias_semana" CHECK ("dias_semana" IN (3, 5))`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "public"."user" DROP CONSTRAINT "CHK_user_dias_semana"`,
    );
    await queryRunner.query(
      `ALTER TABLE "public"."user" DROP COLUMN "dias_semana"`,
    );
  }
}
