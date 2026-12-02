import {
  FormatoImagenEjercicioInvalidoError,
  ImagenEjercicioObligatoriaError,
  TamanoImagenEjercicioExcedidoError,
} from './errores-ejercicios';
import {
  ImagenEjercicio,
  TAMANO_MAXIMO_IMAGEN_BYTES,
} from './imagen-ejercicio.vo';

describe('ImagenEjercicio (VO - CU2)', () => {
  const bufferValido = Buffer.from('contenido-imagen');

  it('CA-002.1: acepta formatos JPG, PNG y WEBP de hasta 5 MB', () => {
    for (const mimetype of ['image/jpeg', 'image/png', 'image/webp']) {
      const vo = ImagenEjercicio.crear({ mimetype, buffer: bufferValido });
      expect(vo.mimetype).toBe(mimetype);
      expect(vo.buffer).toBe(bufferValido);
    }
  });

  it('CA-002.2 (E14): rechaza si falta la imagen o esta vacia con el mensaje exacto', () => {
    expect(() => ImagenEjercicio.crear(undefined)).toThrow(
      ImagenEjercicioObligatoriaError,
    );
    expect(() => ImagenEjercicio.crear(undefined)).toThrow(
      'El ejercicio necesita una imagen',
    );
    expect(() =>
      ImagenEjercicio.crear({ mimetype: 'image/png', buffer: Buffer.alloc(0) }),
    ).toThrow('El ejercicio necesita una imagen');
  });

  it('CA-002.3: rechaza formatos no permitidos como PDF o texto plano', () => {
    expect(() =>
      ImagenEjercicio.crear({
        mimetype: 'application/pdf',
        buffer: bufferValido,
      }),
    ).toThrow(FormatoImagenEjercicioInvalidoError);

    expect(() =>
      ImagenEjercicio.crear({ mimetype: 'text/plain', buffer: bufferValido }),
    ).toThrow(/JPG, PNG o WEBP/);
  });

  it('CA-002.3: rechaza imagenes que superan los 5 MB', () => {
    const demasiadoGrande = Buffer.alloc(TAMANO_MAXIMO_IMAGEN_BYTES + 1, 1);

    expect(() =>
      ImagenEjercicio.crear({
        mimetype: 'image/jpeg',
        buffer: demasiadoGrande,
      }),
    ).toThrow(TamanoImagenEjercicioExcedidoError);
  });
});
