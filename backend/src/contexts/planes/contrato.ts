// Parte de la API publica de Planes sin frameworks: el puerto y los tipos que
// otros contextos (Sesiones, CU8) usan en su dominio y sus casos de uso. Se
// separa de index.ts porque ese archivo tambien exporta PlanesModule y la
// entidad TypeORM, y cargarlo arrastra NestJS y TypeORM.
export {
  PLANES_QUERY,
  type PlanesQuery,
  type PlanVigente,
  type DiaDelPlanVigente,
  type EjercicioPlanificadoVigente,
} from './application/puertos/planes.query';
