// API publica del contexto Sesiones: lo unico que otros contextos pueden importar.
// La regla de ESLint de fronteras prohibe importar sus capas internas.
export { SesionesModule } from './sesiones.module';
export { SesionEntrenamientoOrmEntity } from './infrastructure/sesion-entrenamiento.orm-entity';
export { SesionEjercicioRealizadoOrmEntity } from './infrastructure/sesion-ejercicio-realizado.orm-entity';
export * from './contrato';
