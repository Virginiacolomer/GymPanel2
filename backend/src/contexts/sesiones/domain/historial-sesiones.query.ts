import { RangoFechas } from './rango-fechas.vo';

export const HISTORIAL_SESIONES_QUERY = Symbol('HISTORIAL_SESIONES_QUERY');

export interface EjercicioHistorialLectura {
  readonly ejercicioId: number;
  readonly series: number;
  readonly repeticiones: number;
  readonly cargaKg: number | null;
}

export interface SesionHistorialLectura {
  readonly id: number;
  readonly clienteId: number;
  readonly planId: number;
  readonly numeroDia: number;
  readonly fecha: Date;
  readonly ejercicios: readonly EjercicioHistorialLectura[];
}

// Puerto de lectura puro para CU9 (CA-009.9): solo consulta, nunca modifica
// entidades ni dispara eventos de dominio.
export interface HistorialSesionesQuery {
  listarPorCliente(
    clienteId: number,
    rango: RangoFechas,
  ): Promise<SesionHistorialLectura[]>;
}
