import { Entity } from '../../../shared/domain/entity';
import {
  AsignacionYaReemplazadaError,
  ClienteNoActivoError,
} from './errores-planes';

// Estado de un plan para un cliente (Paso 4: Planes es dueño del "estado del
// plan"). VIGENTE: el unico plan que el cliente usa hoy. REEMPLAZADO: un plan
// que tuvo y que quedo como historial. No hay vuelta atras.
export type EstadoAsignacion = 'VIGENTE' | 'REEMPLAZADO';

// Lo que Planes necesita saber de un cliente para asignarle un plan. Es la
// vision de Planes del cliente (Paso 4), no el Usuario del contexto Usuarios.
export interface ClienteDePlan {
  id: number;
  activo: boolean;
  // R4: tope de dias de su plan. null si el cliente no tiene el dato cargado
  // (registrado antes de CU4): en ese caso R4 no se puede verificar (DT-16).
  diasPorSemana: number | null;
}

interface AsignacionProps {
  id: number;
  clienteId: number;
  planId: number;
  estado: EstadoAsignacion;
  desde: Date;
  hasta: Date | null;
}

export interface Reasignacion {
  // null si el cliente ya tenia ese plan vigente: no cambia nada.
  nueva: AsignacionDePlan | null;
  // La asignacion que paso a REEMPLAZADO, si el cliente tenia otra vigente.
  reemplazada: AsignacionDePlan | null;
}

// Que plan tiene un cliente y desde cuando. Permite que una plantilla se asigne
// a varios clientes, cada uno con su propio estado (decision del equipo:
// plantillas + tabla de asignaciones).
export class AsignacionDePlan extends Entity<number> {
  private readonly _clienteId: number;
  private readonly _planId: number;
  private _estado: EstadoAsignacion;
  private readonly _desde: Date;
  private _hasta: Date | null;

  private constructor(props: AsignacionProps) {
    super(props.id);
    this._clienteId = props.clienteId;
    this._planId = props.planId;
    this._estado = props.estado;
    this._desde = props.desde;
    this._hasta = props.hasta;
  }

  static reconstruir(props: AsignacionProps): AsignacionDePlan {
    return new AsignacionDePlan(props);
  }

  // R9 / CA-006.6. Los casos de uso que crean un plan para el cliente lo
  // verifican antes de guardar el plan, para no dejar un plan sin asignar.
  static verificarQuePuedeRecibirPlan(cliente: ClienteDePlan): void {
    if (!cliente.activo) {
      throw new ClienteNoActivoError();
    }
  }

  // R10 / E16: al asignar un plan nuevo, el vigente pasa a REEMPLAZADO y el
  // nuevo queda como unico vigente. R9 / CA-006.6: solo a un cliente ACTIVO.
  static reasignar(
    cliente: ClienteDePlan,
    vigente: AsignacionDePlan | null,
    planId: number,
    fecha: Date,
  ): Reasignacion {
    AsignacionDePlan.verificarQuePuedeRecibirPlan(cliente);
    if (vigente?.planId === planId) {
      return { nueva: null, reemplazada: null };
    }

    vigente?.reemplazar(fecha);
    const nueva = new AsignacionDePlan({
      id: 0,
      clienteId: cliente.id,
      planId,
      estado: 'VIGENTE',
      desde: fecha,
      hasta: null,
    });
    return { nueva, reemplazada: vigente };
  }

  get clienteId(): number {
    return this._clienteId;
  }

  get planId(): number {
    return this._planId;
  }

  get estado(): EstadoAsignacion {
    return this._estado;
  }

  get desde(): Date {
    return this._desde;
  }

  get hasta(): Date | null {
    return this._hasta;
  }

  private reemplazar(fecha: Date): void {
    if (this._estado !== 'VIGENTE') {
      throw new AsignacionYaReemplazadaError();
    }
    this._estado = 'REEMPLAZADO';
    this._hasta = fecha;
  }
}
