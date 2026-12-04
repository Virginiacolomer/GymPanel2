import { ValueObject } from '../../../../shared/domain/value-object';
import { ApellidoInvalidoError, NombreInvalidoError } from '../errores-usuario';

// Lista blanca de caracteres para nombres y apellidos (HU-004 / HU-005):
// letras (incluye acentos, ñ, ü), espacios simples, apostrofes y guiones.
// Rechaza digitos y simbolos como < > = ; ( ) sin evaluar ataques en si.
export const PATRON_NOMBRE_PERSONA = /^[\p{L}]+(?:[ '-][\p{L}]+)*$/u;

export const MENSAJE_NOMBRE_INVALIDO =
  'El nombre solo puede contener letras, espacios, apostrofes y guiones.';

export const MENSAJE_APELLIDO_INVALIDO =
  'El apellido solo puede contener letras, espacios, apostrofes y guiones.';

export type CampoNombrePersona = 'nombre' | 'apellido';

interface NombrePersonaProps {
  valor: string;
}

export class NombrePersona extends ValueObject<NombrePersonaProps> {
  private constructor(props: NombrePersonaProps) {
    super(props);
  }

  static crear(
    valor: string,
    campo: CampoNombrePersona = 'nombre',
  ): NombrePersona {
    const normalizado = typeof valor === 'string' ? valor.trim() : '';
    if (!normalizado || !PATRON_NOMBRE_PERSONA.test(normalizado)) {
      throw campo === 'apellido'
        ? new ApellidoInvalidoError()
        : new NombreInvalidoError();
    }
    return new NombrePersona({ valor: normalizado });
  }

  get valor(): string {
    return this.props.valor;
  }
}
