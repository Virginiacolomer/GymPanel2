// Parte de la API publica de Planes sin frameworks: el puerto y los tipos que
// otros contextos (Sesiones, CU8) usan en su dominio y sus casos de uso. Se
// separa de index.ts porque ese archivo tambien exporta PlanesModule y la
// entidad TypeORM, y cargarlo arrastra NestJS y TypeORM.
export {
  PLANES_QUERY,
  USO_EJERCICIO_EN_PLANES_QUERY,
  type PlanesQuery,
  type UsoEjercicioEnPlanesQuery,
  type PlanVigente,
  type DiaDelPlanVigente,
  type EjercicioPlanificadoVigente,
} from './application/puertos/planes.query';
