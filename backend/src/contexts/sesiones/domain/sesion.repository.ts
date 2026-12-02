import { SesionEntrenamiento } from './sesion-entrenamiento';

export const SESION_REPOSITORY = Symbol('SESION_REPOSITORY');

// Puerto de persistencia de Sesiones: solo guarda y consulta. No contiene
// reglas de negocio ni expone operaciones de edicion o borrado (R7).
export interface SesionRepository {
  guardar(sesion: SesionEntrenamiento): Promise<SesionEntrenamiento>;
}
