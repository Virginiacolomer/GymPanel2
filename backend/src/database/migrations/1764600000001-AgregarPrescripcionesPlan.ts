import { MigrationInterface, QueryRunner } from 'typeorm';

type PrescripcionGuardada = {
  series: number;
  repeticiones: number;
  carga_kg: number | null;
} | null;

// Misma forma que Prescripcion.desdeTexto, copiada a proposito: una migracion
// es una foto y no tiene que cambiar si despues cambia el dominio.
const FORMATO =
  /^\s*(\d+)\s*[xX×]\s*(\d+)\s*(?:-?\s*(\d+(?:[.,]\d+)?)\s*kg)?\s*$/;

function interpretar(texto: unknown): PrescripcionGuardada {
  if (typeof texto !== 'string') {
    return null;
  }
  const m = FORMATO.exec(texto);
  if (!m) {
    return null;
  }
  const series = Number(m[1]);
  const repeticiones = Number(m[2]);
  if (series <= 0 || repeticiones <= 0) {
    return null;
  }
  return {
    series,
    repeticiones,
    carga_kg: m[3] === undefined ? null : Number(m[3].replace(',', '.')),
  };
}

// CU6: prescripcion estructurada (series x repeticiones x carga en kg) por
// ejercicio planificado, alineada con la columna ejercicios. Se completa
// interpretando el texto de repeticiones; lo que no tiene la forma
// "series x reps" queda en null y el texto original se conserva intacto en
// repeticiones, que sigue existiendo (DT-14).
export class AgregarPrescripcionesPlan1764600000001 implements MigrationInterface {
  name = 'AgregarPrescripcionesPlan1764600000001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "public"."plan_entrenamiento" ADD "prescripciones" jsonb`,
    );

    const filas = (await queryRunner.query(
      `SELECT "id", "repeticiones" FROM "public"."plan_entrenamiento"`,
    )) as Array<{ id: string; repeticiones: unknown }>;

    for (const fila of filas) {
      if (!Array.isArray(fila.repeticiones)) {
        continue;
      }
      const prescripciones = fila.repeticiones.map((dia: unknown) =>
        Array.isArray(dia) ? dia.map((texto) => interpretar(texto)) : null,
      );
      await queryRunner.query(
        `UPDATE "public"."plan_entrenamiento" SET "prescripciones" = $1::jsonb WHERE "id" = $2`,
        [JSON.stringify(prescripciones), fila.id],
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "public"."plan_entrenamiento" DROP COLUMN "prescripciones"`,
    );
  }
}
