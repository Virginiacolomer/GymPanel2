import { Entity } from '../../../shared/domain/entity';
import type { ClienteDePlan } from './asignacion-de-plan';
import {
  PlanEditadoAsignadoNoSeEliminaError,
  PlanEnHistorialNoSeEliminaError,
  PlanExcedeDiasDelClienteError,
  PlanPredeterminadoNoSeEliminaError,
} from './errores-planes';
import {
  DatosDiaPlan,
  EjerciciosPorDia,
  RepeticionesPorDia,
  SemanaDeEntrenamiento,
} from './semana-de-entrenamiento';

// predeterminado: plantilla que arma el admin y se reutiliza.
// editado: copia personalizada para un usuario, creada al editar su plan.
export type TipoPlan = 'predeterminado' | 'editado';

export type DescripcionesDias = Array<string | null> | null;

export interface DatosPlan {
  nombre: string;
  descripcion?: string;
  cantidadDias: number;
  ejercicios: EjerciciosPorDia;
  repeticiones: RepeticionesPorDia;
  descripcionesDias?: DescripcionesDias;
}

// Plan armado por dias para un cliente (CU6).
export interface DatosPlanPorDias {
  nombre: string;
  descripcion?: string;
  dias: DatosDiaPlan[];
}

// En una edicion cada campo es opcional: lo que no llega se conserva.
export type CambiosPlan = Partial<
  Omit<DatosPlan, 'descripcion' | 'descripcionesDias'>
> & {
  descripcion?: string | null;
  descripcionesDias?: DescripcionesDias;
};

interface PlanProps {
  id: number;
  nombre: string;
  descripcion: string | null;
  tipo: TipoPlan;
  semana: SemanaDeEntrenamiento;
  descripcionesDias: DescripcionesDias;
}

export class PlanEntrenamiento extends Entity<number> {
  private _nombre: string;
  private _descripcion: string | null;
  private readonly _tipo: TipoPlan;
  private _semana: SemanaDeEntrenamiento;
  private _descripcionesDias: DescripcionesDias;

  private constructor(props: PlanProps) {
    super(props.id);
    this._nombre = props.nombre;
    this._descripcion = props.descripcion;
    this._tipo = props.tipo;
    this._semana = props.semana;
    this._descripcionesDias = props.descripcionesDias;
  }

  // Un plan nuevo todavia no tiene id: lo asigna la base al guardarlo (0).
  static crearPredeterminado(datos: DatosPlan): PlanEntrenamiento {
    return PlanEntrenamiento.nuevo('predeterminado', datos);
  }

  static crearEditado(datos: DatosPlan): PlanEntrenamiento {
    return PlanEntrenamiento.nuevo('editado', datos);
  }

  // CU6: el entrenador arma el plan de un cliente por dias, con prescripciones.
  // Es una copia personalizada (tipo editado), no una plantilla.
  static crearPersonalizado(datos: DatosPlanPorDias): PlanEntrenamiento {
    return new PlanEntrenamiento({
      id: 0,
      nombre: datos.nombre.trim(),
      descripcion: datos.descripcion?.trim() ?? null,
      tipo: 'editado',
      semana: SemanaDeEntrenamiento.desdeDias(datos.dias),
      descripcionesDias: null,
    });
  }

  static reconstruir(props: PlanProps): PlanEntrenamiento {
    return new PlanEntrenamiento(props);
  }

  private static nuevo(tipo: TipoPlan, datos: DatosPlan): PlanEntrenamiento {
    return new PlanEntrenamiento({
      id: 0,
      nombre: datos.nombre.trim(),
      descripcion: datos.descripcion?.trim() ?? null,
      tipo,
      semana: SemanaDeEntrenamiento.crear(
        datos.cantidadDias,
        datos.ejercicios,
        datos.repeticiones,
      ),
      descripcionesDias: datos.descripcionesDias ?? null,
    });
  }

  get nombre(): string {
    return this._nombre;
  }

  get descripcion(): string | null {
    return this._descripcion;
  }

  get tipo(): TipoPlan {
    return this._tipo;
  }

  get semana(): SemanaDeEntrenamiento {
    return this._semana;
  }

  get descripcionesDias(): DescripcionesDias {
    return this._descripcionesDias;
  }

  // La semana se vuelve a validar completa con los valores combinados: si se
  // baja cantidadDias sin mandar la semana nueva, los dias sobrantes fallan.
  editar(cambios: CambiosPlan): void {
    const cantidadDias = cambios.cantidadDias ?? this._semana.cantidadDias;
    this._semana = SemanaDeEntrenamiento.crear(
      cantidadDias,
      cambios.ejercicios ?? this._semana.ejercicios,
      cambios.repeticiones ?? this._semana.repeticiones,
    );

    this._nombre = cambios.nombre?.trim() ?? this._nombre;
    if (cambios.descripcion !== undefined) {
      this._descripcion = cambios.descripcion?.trim() || null;
    }
    if (cambios.descripcionesDias !== undefined) {
      this._descripcionesDias = cambios.descripcionesDias;
    }
  }

  // R4 / E3: el plan no puede tener mas dias que los que el cliente va al
  // gimnasio por semana. R5: puede tener menos. Sin el dato del cliente no hay
  // contra que comparar y no se rechaza (DT-16).
  verificarDiasDelCliente(cliente: ClienteDePlan): void {
    const { diasPorSemana } = cliente;
    if (diasPorSemana !== null && this._semana.cantidadDias > diasPorSemana) {
      throw new PlanExcedeDiasDelClienteError(
        this._semana.cantidadDias,
        diasPorSemana,
      );
    }
  }

  // Un predeterminado no se elimina nunca. Un editado, solo si no es el plan
  // vigente de nadie ni quedo en el historial de un cliente como REEMPLAZADO
  // (R10: el historial de planes no se pierde).
  verificarQueSePuedeEliminar(asignaciones: {
    vigentes: number;
    reemplazadas: number;
  }): void {
    if (this._tipo === 'predeterminado') {
      throw new PlanPredeterminadoNoSeEliminaError();
    }
    if (asignaciones.vigentes > 0) {
      throw new PlanEditadoAsignadoNoSeEliminaError();
    }
    if (asignaciones.reemplazadas > 0) {
      throw new PlanEnHistorialNoSeEliminaError();
    }
  }
}
