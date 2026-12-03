import { ReglaDeNegocioError } from '../../../shared/domain/domain-error';
import { Entity } from '../../../shared/domain/entity';
import { Email } from './value-objects/email.vo';
import { EstadoUsuario, UserStatus } from './value-objects/estado-usuario.vo';
import {
  SoloClientesCambianDeEstadoError,
  TransicionDeEstadoInvalidaError,
} from './errores-usuario';
import { Rol } from './value-objects/rol.vo';
import { DiasPorSemana } from './value-objects/dias-por-semana.vo';
import { NombrePersona } from './value-objects/nombre-persona.vo';
import { Dni } from './value-objects/dni.vo';

export interface UsuarioCrearProps {
  nombre: string;
  apellido: string;
  dni: string;
  email: Email;
  passwordHash: string;
  rol?: Rol;
  estado?: EstadoUsuario;
  planEntrenamientoId?: number | null;
  diasPorSemana?: DiasPorSemana | null;
}

export interface UsuarioEntrenadorCrearProps {
  nombre: string;
  apellido: string;
  dni: string;
  email: Email;
  passwordHash: string;
}

export interface UsuarioReconstituirProps {
  id: number;
  nombre: string;
  apellido: string;
  dni: string;
  email: Email;
  passwordHash: string;
  rol: Rol;
  estado: EstadoUsuario;
  planEntrenamientoId: number | null;
  // null: cliente registrado antes de CU4 o sin el dato cargado.
  diasPorSemana: DiasPorSemana | null;
}

export class Usuario extends Entity<number> {
  private _nombre: string;
  private _apellido: string;
  private _dni: string;
  private _email: Email;
  private _passwordHash: string;
  private _rol: Rol;
  private _estado: EstadoUsuario;
  private _planEntrenamientoId: number | null;
  private readonly _diasPorSemana: DiasPorSemana | null;

  private constructor(props: UsuarioReconstituirProps) {
    super(props.id);
    this._nombre = props.nombre;
    this._apellido = props.apellido;
    this._dni = props.dni;
    this._email = props.email;
    this._passwordHash = props.passwordHash;
    this._rol = props.rol;
    this._estado = props.estado;
    this._planEntrenamientoId = props.planEntrenamientoId;
    this._diasPorSemana = props.diasPorSemana;
  }

  static nuevo(props: UsuarioCrearProps): Usuario {
    const nombre = NombrePersona.crear(props.nombre, 'nombre');
    const apellido = NombrePersona.crear(props.apellido, 'apellido');
    const dni = Dni.crear(props.dni);

    return new Usuario({
      id: 0,
      nombre: nombre.valor,
      apellido: apellido.valor,
      dni: dni.valor,
      email: props.email,
      passwordHash: props.passwordHash,
      rol: props.rol ?? Rol.cliente(),
      estado: props.estado ?? EstadoUsuario.creado(),
      planEntrenamientoId: props.planEntrenamientoId ?? null,
      diasPorSemana: props.diasPorSemana ?? null,
    });
  }

  // CU5 / R2: un entrenador registrado por otro entrenador nace con rol
  // ENTRENADOR directamente en estado ACTIVO y sin plan ni dias por semana.
  static nuevoEntrenador(props: UsuarioEntrenadorCrearProps): Usuario {
    const nombre = NombrePersona.crear(props.nombre, 'nombre');
    const apellido = NombrePersona.crear(props.apellido, 'apellido');
    const dni = Dni.crear(props.dni);

    return new Usuario({
      id: 0,
      nombre: nombre.valor,
      apellido: apellido.valor,
      dni: dni.valor,
      email: props.email,
      passwordHash: props.passwordHash,
      rol: Rol.entrenador(),
      estado: EstadoUsuario.activo(),
      planEntrenamientoId: null,
      diasPorSemana: null,
    });
  }

  static reconstituir(props: UsuarioReconstituirProps): Usuario {
    return new Usuario(props);
  }

  get nombre(): string {
    return this._nombre;
  }

  get apellido(): string {
    return this._apellido;
  }

  get dni(): string {
    return this._dni;
  }

  get email(): Email {
    return this._email;
  }

  get passwordHash(): string {
    return this._passwordHash;
  }

  get rol(): Rol {
    return this._rol;
  }

  get estado(): EstadoUsuario {
    return this._estado;
  }

  get diasPorSemana(): DiasPorSemana | null {
    return this._diasPorSemana;
  }

  get planEntrenamientoId(): number | null {
    return this._planEntrenamientoId;
  }

  // R9: un cliente recien registrado (CREADO) queda habilitado al activarlo.
  activar(): void {
    this.transicionar(UserStatus.CREADO, UserStatus.ACTIVO);
  }

  // R8: un cliente dado de baja conserva sus datos e historial, pero no puede
  // operar. Se da de baja en vez de borrarlo para no perder el historial.
  darDeBaja(): void {
    this.transicionar(UserStatus.ACTIVO, UserStatus.BAJA);
  }

  reactivar(): void {
    this.transicionar(UserStatus.BAJA, UserStatus.ACTIVO);
  }

  // Punto de entrada del PATCH /users/:id/estado: traduce el estado pedido al
  // comando de dominio que corresponde, segun el estado actual.
  cambiarEstado(nuevoEstado: EstadoUsuario): void {
    const actual = this._estado.valor;
    const destino = nuevoEstado.valor;

    if (destino === UserStatus.ACTIVO && actual === UserStatus.CREADO) {
      return this.activar();
    }
    if (destino === UserStatus.ACTIVO && actual === UserStatus.BAJA) {
      return this.reactivar();
    }
    if (destino === UserStatus.BAJA) {
      return this.darDeBaja();
    }
    throw new TransicionDeEstadoInvalidaError(actual, destino);
  }

  private transicionar(desde: UserStatus, hacia: UserStatus): void {
    if (!this._rol.esCliente()) {
      throw new SoloClientesCambianDeEstadoError();
    }
    if (this._estado.valor !== desde) {
      throw new TransicionDeEstadoInvalidaError(this._estado.valor, hacia);
    }
    this._estado = EstadoUsuario.crear(hacia);
  }

  asignarPlan(planId: number): void {
    if (!this._estado.esActivo()) {
      throw new ReglaDeNegocioError(
        'Solo se puede asignar un plan a un cliente activo.',
      );
    }
    this._planEntrenamientoId = planId;
  }

  desasignarPlan(): void {
    this._planEntrenamientoId = null;
  }
}
