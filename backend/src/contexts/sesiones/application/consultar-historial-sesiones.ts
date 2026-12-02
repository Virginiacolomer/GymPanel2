import { Inject, Injectable } from '@nestjs/common';
import { EJERCICIOS_QUERY, EjerciciosQuery } from '../../ejercicios/contrato';
import { UserRole } from '../../usuarios/contrato';
import { HistorialAjenoError } from '../domain/errores-sesiones';
import {
  HISTORIAL_SESIONES_QUERY,
  HistorialSesionesQuery,
} from '../domain/historial-sesiones.query';
import { RangoFechas } from '../domain/rango-fechas.vo';

export interface ConsultarHistorialSesionesInput {
  usuarioIdAutenticado: number;
  rolAutenticado: UserRole;
  clienteIdSolicitado: number;
  desde?: string;
  hasta?: string;
}

export interface EjercicioHistorialConNombre {
  readonly ejercicioId: number;
  readonly nombre: string;
  readonly series: number;
  readonly repeticiones: number;
  readonly cargaKg: number | null;
}

export interface SesionHistorialConNombres {
  readonly id: number;
  readonly clienteId: number;
  readonly planId: number;
  readonly numeroDia: number;
  readonly fecha: Date;
  readonly ejercicios: readonly EjercicioHistorialConNombre[];
}

// Caso de uso de consulta CU9 (HU-009): historial cronologico de sesiones
// con filtro opcional por rango de fechas, estrictamente de solo lectura.
@Injectable()
export class ConsultarHistorialSesiones {
  constructor(
    @Inject(HISTORIAL_SESIONES_QUERY)
    private readonly historial: HistorialSesionesQuery,
    @Inject(EJERCICIOS_QUERY)
    private readonly ejercicios: EjerciciosQuery,
  ) {}

  async ejecutar(
    input: ConsultarHistorialSesionesInput,
  ): Promise<SesionHistorialConNombres[]> {
    // CA-009.7: un cliente solo puede consultar su propio historial.
    if (
      input.rolAutenticado === UserRole.CLIENTE &&
      input.usuarioIdAutenticado !== input.clienteIdSolicitado
    ) {
      throw new HistorialAjenoError();
    }

    // CA-009.2, CA-009.3, CA-009.5: valida y construye el rango inclusivo.
    const rango = RangoFechas.crear(input.desde, input.hasta);

    const sesiones = await this.historial.listarPorCliente(
      input.clienteIdSolicitado,
      rango,
    );

    if (sesiones.length === 0) {
      return [];
    }

    const idsUnicos = Array.from(
      new Set(
        sesiones.flatMap((sesion) =>
          sesion.ejercicios.map((ejercicio) => ejercicio.ejercicioId),
        ),
      ),
    );

    const entradas = await Promise.all(
      idsUnicos.map(async (id): Promise<[number, string]> => {
        const nombre = await this.ejercicios.buscarNombrePorId(id);
        return [id, nombre ?? `Ejercicio #${id}`];
      }),
    );
    const nombresPorId = new Map<number, string>(entradas);

    return sesiones.map((sesion) => ({
      id: sesion.id,
      clienteId: sesion.clienteId,
      planId: sesion.planId,
      numeroDia: sesion.numeroDia,
      fecha: sesion.fecha,
      ejercicios: sesion.ejercicios.map((ejercicio) => ({
        ejercicioId: ejercicio.ejercicioId,
        nombre:
          nombresPorId.get(ejercicio.ejercicioId) ??
          `Ejercicio #${ejercicio.ejercicioId}`,
        series: ejercicio.series,
        repeticiones: ejercicio.repeticiones,
        cargaKg: ejercicio.cargaKg,
      })),
    }));
  }
}
