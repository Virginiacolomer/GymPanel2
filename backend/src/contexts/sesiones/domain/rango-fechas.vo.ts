import { RangoFechasInvalidoError } from './errores-sesiones';

const PATRON_FECHA_SOLA = /^(\d{4})-(\d{2})-(\d{2})$/;

function parsearLimiteFecha(
  valor: string | undefined,
  esFinDeDia: boolean,
  nombreCampo: string,
): Date | null {
  if (valor === undefined || valor.trim() === '') {
    return null;
  }

  const limpio = valor.trim();
  const matchSoloFecha = PATRON_FECHA_SOLA.exec(limpio);

  if (matchSoloFecha) {
    const anio = Number(matchSoloFecha[1]);
    const mes = Number(matchSoloFecha[2]);
    const dia = Number(matchSoloFecha[3]);

    const fecha = esFinDeDia
      ? new Date(Date.UTC(anio, mes - 1, dia, 23, 59, 59, 999))
      : new Date(Date.UTC(anio, mes - 1, dia, 0, 0, 0, 0));

    if (
      fecha.getUTCFullYear() !== anio ||
      fecha.getUTCMonth() !== mes - 1 ||
      fecha.getUTCDate() !== dia
    ) {
      throw new RangoFechasInvalidoError(
        `La fecha ${nombreCampo} no es una fecha válida.`,
      );
    }

    return fecha;
  }

  const fecha = new Date(limpio);
  if (Number.isNaN(fecha.getTime())) {
    throw new RangoFechasInvalidoError(
      `La fecha ${nombreCampo} debe tener un formato ISO 8601 válido.`,
    );
  }

  return fecha;
}

// Value Object para filtrar el historial de sesiones por rango inclusivo de
// fechas (CU9, CA-009.2, CA-009.3, CA-009.5).
export class RangoFechas {
  private constructor(
    readonly desde: Date | null,
    readonly hasta: Date | null,
  ) {}

  static crear(desde?: string, hasta?: string): RangoFechas {
    const fechaDesde = parsearLimiteFecha(desde, false, 'desde');
    const fechaHasta = parsearLimiteFecha(hasta, true, 'hasta');

    if (
      fechaDesde &&
      fechaHasta &&
      fechaDesde.getTime() > fechaHasta.getTime()
    ) {
      throw new RangoFechasInvalidoError(
        'La fecha desde no puede ser posterior a la fecha hasta.',
      );
    }

    return new RangoFechas(fechaDesde, fechaHasta);
  }
}
