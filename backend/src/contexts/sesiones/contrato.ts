// Parte de la API publica de Sesiones sin frameworks: el agregado y el puerto
// de persistencia para consumo de otros modulos sin arrastrar NestJS/TypeORM.
export {
  SESION_REPOSITORY,
  type SesionRepository,
} from './domain/sesion.repository';
export { SesionEntrenamiento } from './domain/sesion-entrenamiento';
