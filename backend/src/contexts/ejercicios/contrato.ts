// Parte de la API publica de Ejercicios sin frameworks: el puerto que otros
// contextos usan (Planes, CU6). Se separa de index.ts porque ese archivo
// tambien exporta EjerciciosModule y entidades TypeORM.
export {
  EJERCICIOS_QUERY,
  type EjerciciosQuery,
} from './application/puertos/ejercicios.query';
