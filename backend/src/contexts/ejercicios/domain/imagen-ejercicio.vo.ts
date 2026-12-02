import { ValueObject } from '../../../shared/domain/value-object';
import { ArchivoImagen } from './almacenamiento-imagenes';
import {
  FormatoImagenEjercicioInvalidoError,
  ImagenEjercicioObligatoriaError,
  TamanoImagenEjercicioExcedidoError,
} from './errores-ejercicios';

export const FORMATOS_IMAGEN_PERMITIDOS = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

export const TAMANO_MAXIMO_IMAGEN_BYTES = 5 * 1024 * 1024;

interface ImagenEjercicioProps {
  mimetype: string;
  buffer: Buffer;
}

// Value Object de imagen obligatoria para CU2 (E14, CA-002.2 y CA-002.3).
export class ImagenEjercicio extends ValueObject<ImagenEjercicioProps> {
  private constructor(props: ImagenEjercicioProps) {
    super(props);
  }

  static crear(archivo?: ArchivoImagen | null): ImagenEjercicio {
    if (!archivo || !archivo.buffer || archivo.buffer.length === 0) {
      throw new ImagenEjercicioObligatoriaError();
    }

    const mimetype = archivo.mimetype?.trim().toLowerCase() ?? '';
    const formatoValido = (
      FORMATOS_IMAGEN_PERMITIDOS as readonly string[]
    ).includes(mimetype);
    if (!formatoValido) {
      throw new FormatoImagenEjercicioInvalidoError();
    }

    if (archivo.buffer.length > TAMANO_MAXIMO_IMAGEN_BYTES) {
      throw new TamanoImagenEjercicioExcedidoError();
    }

    return new ImagenEjercicio({ mimetype, buffer: archivo.buffer });
  }

  get mimetype(): string {
    return this.props.mimetype;
  }

  get buffer(): Buffer {
    return this.props.buffer;
  }

  get archivo(): ArchivoImagen {
    return {
      mimetype: this.props.mimetype,
      buffer: this.props.buffer,
    };
  }
}
