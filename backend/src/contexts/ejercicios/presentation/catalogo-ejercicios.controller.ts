import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard, Roles, RolesGuard, MensajeSinPermiso } from '../../auth';
import { ListarCatalogoEjercicios } from '../application/listar-catalogo-ejercicios';
import { ListarCatalogoEjerciciosQueryDto } from './listar-catalogo-ejercicios.query.dto';
import { ROLES_GESTION_EJERCICIOS } from './roles-gestion-ejercicios';

@Controller('ejercicios')
export class CatalogoEjerciciosController {
  constructor(
    private readonly listarCatalogoEjercicios: ListarCatalogoEjercicios,
  ) {}

  // CU1 Consultar ejercicios. GET /ejercicios?nombre=...
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(...ROLES_GESTION_EJERCICIOS)
  @MensajeSinPermiso(
    'El catálogo de ejercicios es exclusivo para entrenadores.',
  )
  @Get()
  listar(@Query() query: ListarCatalogoEjerciciosQueryDto) {
    return this.listarCatalogoEjercicios.ejecutar(query.nombre);
  }
}
