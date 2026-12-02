import { ValueObject } from '../../../../shared/domain/value-object';
import { DniInvalidoError } from '../errores-usuario';

// DNI argentino sin puntos: 7 u 8 digitos (obligatorio para clientes y
// entrenadores, HU-004 / HU-005).
export const PATRON_DNI = /^\d{7,8}$/;

export const MENSAJE_DNI_INVALIDO =
  'El DNI debe tener 7 u 8 digitos, sin puntos.';

interface DniProps {
  valor: string;
}

export class Dni extends ValueObject<DniProps> {
  private constructor(props: DniProps) {
    super(props);
  }

  static crear(valor: string): Dni {
    const normalizado = typeof valor === 'string' ? valor.trim() : '';
    if (!PATRON_DNI.test(normalizado)) {
      throw new DniInvalidoError();
    }
    return new Dni({ valor: normalizado });
  }

  get valor(): string {
    return this.props.valor;
  }
}
