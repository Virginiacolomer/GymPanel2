import { ValueObject } from '../../../../shared/domain/value-object';
import { ReglaDeNegocioError } from '../../../../shared/domain/domain-error';

export enum UserRole {
  CLIENTE = 'CLIENTE',
  ENTRENADOR = 'ENTRENADOR',
}

export interface RolProps {
  valor: UserRole;
}

export class Rol extends ValueObject<RolProps> {
  private constructor(props: RolProps) {
    super(props);
  }

  static crear(rol: string | UserRole): Rol {
    if (!rol || !Object.values(UserRole).includes(rol as UserRole)) {
      throw new ReglaDeNegocioError(`Rol invalido: ${rol}`);
    }
    return new Rol({ valor: rol as UserRole });
  }

  static cliente(): Rol {
    return new Rol({ valor: UserRole.CLIENTE });
  }

  static entrenador(): Rol {
    return new Rol({ valor: UserRole.ENTRENADOR });
  }

  get valor(): UserRole {
    return this.props.valor;
  }

  esEntrenador(): boolean {
    return this.props.valor === UserRole.ENTRENADOR;
  }

  esCliente(): boolean {
    return this.props.valor === UserRole.CLIENTE;
  }
}
