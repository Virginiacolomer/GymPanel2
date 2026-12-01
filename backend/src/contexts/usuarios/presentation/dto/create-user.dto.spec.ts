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

  it('acepta nombres y apellidos con acentos, espacios, apóstrofes y guiones, y DNI de 7 u 8 dígitos', async () => {
    const errores = await validarDto({
      ...payloadValido(),
      nombre: 'María José',
      apellido: "O'Connor Pérez-González",
      dni: '7123456',
    });

    expect(errores).toHaveLength(0);
  });

  it('rechaza DNI con formato distinto de 7 u 8 dígitos', async () => {
    const erroresCorto = await validarDto({
      ...payloadValido(),
      dni: '123456',
    });
    const erroresConPuntos = await validarDto({
      ...payloadValido(),
      dni: '38.123.456',
    });
    const erroresMalicioso = await validarDto({
      ...payloadValido(),
      dni: '<script>',
    });

    expect(erroresCorto.map((e) => e.property)).toContain('dni');
    expect(erroresConPuntos.map((e) => e.property)).toContain('dni');
    expect(erroresMalicioso.map((e) => e.property)).toContain('dni');
  });

  it('rechaza caracteres no permitidos (XSS / SQLi / dígitos) en nombre y apellido', async () => {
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
