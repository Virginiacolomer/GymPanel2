import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthGuardsModule } from '../auth';
import { PlanesQueryModule } from '../planes/planes-query.module';
import { EJERCICIO_REPOSITORY } from './domain/ejercicio.repository';
import { GRUPO_MUSCULAR_REPOSITORY } from './domain/grupo-muscular.repository';
import { ALMACENAMIENTO_IMAGENES } from './domain/almacenamiento-imagenes';
import { EjercicioOrmEntity } from './infrastructure/ejercicio.orm-entity';
import { GrupoMuscularOrmEntity } from './infrastructure/grupo-muscular.orm-entity';
import { TypeOrmEjercicioRepository } from './infrastructure/typeorm-ejercicio.repository';
import { TypeOrmGrupoMuscularRepository } from './infrastructure/typeorm-grupo-muscular.repository';
import { SupabaseAlmacenamientoImagenesAdapter } from './infrastructure/supabase-almacenamiento-imagenes.adapter';
import { CrearEjercicio } from './application/crear-ejercicio';
import { ActualizarEjercicio } from './application/actualizar-ejercicio';
import { EliminarEjercicio } from './application/eliminar-ejercicio';
import { BuscarEjercicioPorId } from './application/buscar-ejercicio-por-id';
import { SubirImagenEjercicio } from './application/subir-imagen-ejercicio';
import { CrearGrupoMuscular } from './application/crear-grupo-muscular';
import { ActualizarGrupoMuscular } from './application/actualizar-grupo-muscular';
import { ListarGruposMusculares } from './application/listar-grupos-musculares';
import { ListarGruposMuscularesResumen } from './application/listar-grupos-musculares-resumen';
import { BuscarGrupoMuscularPorId } from './application/buscar-grupo-muscular-por-id';
import { ListarEjerciciosPorGrupo } from './application/listar-ejercicios-por-grupo';
import { ListarCatalogoEjercicios } from './application/listar-catalogo-ejercicios';
import { RegistrarEjercicioConImagen } from './application/registrar-ejercicio-con-imagen';
import { EjerciciosController } from './presentation/ejercicios.controller';
import { CatalogoEjerciciosController } from './presentation/catalogo-ejercicios.controller';
import { EJERCICIOS_QUERY } from './application/puertos/ejercicios.query';
import { ConsultarEjercicios } from './application/consultar-ejercicios';

@Module({
  imports: [
    TypeOrmModule.forFeature([EjercicioOrmEntity, GrupoMuscularOrmEntity]),
    AuthGuardsModule,
    PlanesQueryModule,
  ],
  controllers: [EjerciciosController, CatalogoEjerciciosController],
  providers: [
    {
      provide: EJERCICIO_REPOSITORY,
      useClass: TypeOrmEjercicioRepository,
    },
    {
      provide: GRUPO_MUSCULAR_REPOSITORY,
      useClass: TypeOrmGrupoMuscularRepository,
    },
    {
      provide: ALMACENAMIENTO_IMAGENES,
      useClass: SupabaseAlmacenamientoImagenesAdapter,
    },
    CrearEjercicio,
    ActualizarEjercicio,
    EliminarEjercicio,
    BuscarEjercicioPorId,
    SubirImagenEjercicio,
    CrearGrupoMuscular,
    ActualizarGrupoMuscular,
    ListarGruposMusculares,
    ListarGruposMuscularesResumen,
    BuscarGrupoMuscularPorId,
    ListarEjerciciosPorGrupo,
    ListarCatalogoEjercicios,
    RegistrarEjercicioConImagen,
    { provide: EJERCICIOS_QUERY, useClass: ConsultarEjercicios },
  ],
  // EJERCICIOS_QUERY: puerto para otros contextos (Planes, CU6).
  exports: [TypeOrmModule, EJERCICIOS_QUERY],
})
export class EjerciciosModule {}
