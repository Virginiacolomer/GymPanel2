// API publica del contexto Planes: lo unico que otros contextos pueden importar.
// La regla de ESLint de fronteras prohibe importar sus capas internas.
export { PlanesModule } from './planes.module';
export { PlanesQueryModule } from './planes-query.module';
export { PlanEntrenamientoOrmEntity } from './persistencia';
export * from './contrato';
