import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard, Roles, RolesGuard, MensajeSinPermiso } from '../../auth';
import { EliminarEjercicio } from '../application/eliminar-ejercicio';
import { ListarCatalogoEjercicios } from '../application/listar-catalogo-ejercicios';
import { RegistrarEjercicioConImagen } from '../application/registrar-ejercicio-con-imagen';
import { ListarCatalogoEjerciciosQueryDto } from './listar-catalogo-ejercicios.query.dto';
import { RegistrarEjercicioDto } from './registrar-ejercicio.dto';
import { ROLES_GESTION_EJERCICIOS } from './roles-gestion-ejercicios';

// Techo tecnico en Multer (10 MB) superior al limite de negocio (5 MB) para que
// sea el VO ImagenEjercicio quien valide y devuelva el mensaje de dominio (CA-002.3).
const TECHO_TECNICO_MULTER_BYTES = 10 * 1024 * 1024;

@Controller('ejercicios')
export class CatalogoEjerciciosController {
  constructor(
    private readonly listarCatalogoEjercicios: ListarCatalogoEjercicios,
    private readonly registrarEjercicioConImagen: RegistrarEjercicioConImagen,
    private readonly eliminarEjercicio: EliminarEjercicio,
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

  // CU2 Registrar ejercicio con imagen obligatoria. POST /ejercicios (multipart/form-data)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(...ROLES_GESTION_EJERCICIOS)
  @Post()
  @UseInterceptors(
    FileInterceptor('imagen', {
      limits: { fileSize: TECHO_TECNICO_MULTER_BYTES },
    }),
  )
  registrar(
    @Body() dto: RegistrarEjercicioDto,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    return this.registrarEjercicioConImagen.ejecutar({
      nombre: dto.nombre,
      descripcion: dto.descripcion,
      grupoMuscularId: dto.grupo_muscular_id,
      imagen: file
        ? { mimetype: file.mimetype, buffer: file.buffer }
        : undefined,
    });
  }

  // CU2 (CA-002.5) Eliminar ejercicio validando que no este en uso. DELETE /ejercicios/:id
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(...ROLES_GESTION_EJERCICIOS)
  @Delete(':id')
  eliminar(@Param('id', ParseIntPipe) id: number) {
    return this.eliminarEjercicio.ejecutar(id);
  }
}
