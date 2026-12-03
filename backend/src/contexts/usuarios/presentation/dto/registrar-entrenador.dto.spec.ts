import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { RegistrarEntrenadorDto } from './registrar-entrenador.dto';

async function validarDto(payload: Record<string, unknown>) {
  const dto = plainToInstance(RegistrarEntrenadorDto, payload);
  return validate(dto);
}

describe('HU-005: RegistrarEntrenadorDto (validación de entrada)', () => {
  const payloadValido = () => ({
    nombre: 'Lucia',
    apellido: 'Mendez',
    dni: '37654321',
    email: 'lucia@mail.com',
    password: 'Password123',
  });

  it('acepta un payload valido completo', async () => {
    expect(await validarDto(payloadValido())).toHaveLength(0);
  });

  it('rechaza cuando faltan campos obligatorios (incluido dni)', async () => {
    const errores = await validarDto({});
    expect(errores.map((e) => e.property)).toEqual(
      expect.arrayContaining([
        'email',
        'nombre',
        'apellido',
        'dni',
        'password',
      ]),
    );
  });

  it('rechaza email invalido, DNI invalido y caracteres no permitidos en nombre/apellido', async () => {
    const errEmail = await validarDto({
      ...payloadValido(),
      email: "coach@mail.com'; DROP TABLE entrenadores;--",
    });
    const errDni = await validarDto({ ...payloadValido(), dni: '123' });
    const errNombre = await validarDto({
      ...payloadValido(),
      nombre: "' OR 1=1 --",
      apellido: '<img src=x onerror=alert(1)>',
    });

    expect(errEmail.map((e) => e.property)).toContain('email');
    expect(errDni.map((e) => e.property)).toContain('dni');
    expect(errNombre.map((e) => e.property)).toEqual(
      expect.arrayContaining(['nombre', 'apellido']),
    );
  });
});
