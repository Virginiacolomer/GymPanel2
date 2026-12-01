import { ValueObject } from '../../../../shared/domain/value-object';
import { DiasPorSemanaInvalidosError } from '../errores-usuario';

interface DiasPorSemanaProps {
  valor: number;
}

// Dias por semana del cliente (lenguaje ubicuo, Paso 3): frecuencia con la que
// va al gimnasio y tope de dias de su plan (R4). R5: hoy solo 3 o 5. Los
// valores admitidos viven solo aca para poder cambiarlos (Paso 12).
export class DiasPorSemana extends ValueObject<DiasPorSemanaProps> {
  static readonly PERMITIDOS: readonly number[] = [3, 5];

  private constructor(props: DiasPorSemanaProps) {
    super(props);
  }

  static crear(valor: number): DiasPorSemana {
    if (!DiasPorSemana.PERMITIDOS.includes(valor)) {
      throw new DiasPorSemanaInvalidosError();
    }
    return new DiasPorSemana({ valor });
  }

  get valor(): number {
    return this.props.valor;
  }
}
