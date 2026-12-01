import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateUserDto } from './create-user.dto';

async function validarDto(payload: Record<string, unknown>) {
  const dto = plainToInstance(CreateUserDto, payload);
  return validate(dto);
}

describe('HU-004: CreateUserDto (validación de entrada)', () => {
  const payloadValido = () => ({
    nombre: 'Tomas',
    apellido: 'Ferreyra',
    dni: '38123456',
    email: 'tomas@mail.com',
    password: 'Password123',
  });

  it('acepta un payload válido completo', async () => {
    const errores = await validarDto(payloadValido());
    expect(errores).toHaveLength(0);
  });

  it('rechaza cuando faltan todos los campos obligatorios', async () => {
    const errores = await validarDto({});
    const propiedadesConError = errores.map((e) => e.property);

    expect(propiedadesConError).toEqual(
      expect.arrayContaining([
        'email',
        'nombre',
        'apellido',
        'dni',
        'password',
      ]),
    );
  });

  it('rechaza un email con formato inválido', async () => {
    const errores = await validarDto({
      ...payloadValido(),
      email: 'no-es-un-email',
    });

    expect(errores.map((e) => e.property)).toContain('email');
  });

  it('rechaza intento de SQL Injection en el campo email', async () => {
    const errores = await validarDto({
      ...payloadValido(),
      email: "test@mail.com'; DROP TABLE clientes;--",
    });

    expect(errores.map((e) => e.property)).toContain('email');
  });

  it('rechaza entradas malintencionadas (XSS / SQLi) en nombre y apellido', async () => {
    const erroresXss = await validarDto({
      ...payloadValido(),
      nombre: "<script>alert('xss')</script>",
      apellido: '<img src=x onerror=alert(1)>',
    });
    const erroresSqli = await validarDto({
      ...payloadValido(),
      nombre: "' OR 1=1 --",
    });

    expect(erroresXss.length).toBeGreaterThan(0);
    expect(erroresSqli.length).toBeGreaterThan(0);
  });
});
