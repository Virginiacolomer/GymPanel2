import { INestApplication } from '@nestjs/common';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { createTestApp, Fixtures, PASSWORD } from './support/test-app';

describe('HU-005: Registrar entrenador (CU5) (e2e - TDD)', () => {
  let app: INestApplication<App>;
  let fx: Fixtures;
  let dataSource: DataSource;
  let entrenadorToken: string;

  beforeAll(async () => {
    app = await createTestApp();
    fx = new Fixtures(app);
    dataSource = app.get(DataSource);
    entrenadorToken = await fx.entrenadorToken();
  });

  afterAll(async () => {
    await fx.cleanup();
    await app.close();
  });

  const entrenadorAuth = () => ({ Authorization: `Bearer ${entrenadorToken}` });

  describe('Escenario 1: Registro exitoso de un nuevo entrenador (CU5)', () => {
    it('crea el entrenador con rol ENTRENADOR directamente activo (201), guarda contraseña hasheada, no la expone y permite iniciar sesión inmediatamente', async () => {
      const email = fx.email('hu005-coach');

      const res = await fx
        .http()
        .post('/users/entrenadores')
        .set(entrenadorAuth())
        .send({
          nombre: 'Lucia',
          apellido: 'Mendez',
          dni: '37654321',
          email: email.toUpperCase(),
          password: PASSWORD,
        })
        .expect(201);

      fx.trackUser(res.body.id);

      expect(res.body).toMatchObject({
        id: expect.any(Number),
        nombre: 'Lucia',
        apellido: 'Mendez',
        dni: '37654321',
        email,
        role: 'ENTRENADOR',
        estado: 'activo',
      });
      expect(res.body).not.toHaveProperty('password');
      expect(res.body).not.toHaveProperty('passwordHash');
      expect(res.body).not.toHaveProperty('password_hash');

      // CA6: Contraseña almacenada únicamente como hash en la BD.
      const rows: Array<{ password_hash: string }> = await dataSource.query(
        `SELECT password_hash FROM "public"."user" WHERE id = $1`,
        [res.body.id],
      );
      expect(rows).toHaveLength(1);
      expect(rows[0].password_hash).not.toBe(PASSWORD);
      expect(rows[0].password_hash).toMatch(/^\$2[aby]\$/);

      // CA1: El nuevo entrenador queda habilitado inmediatamente para iniciar sesión.
      const loginRes = await fx
        .http()
        .post('/auth/login')
        .send({ email, password: PASSWORD })
        .expect(201);

      expect(loginRes.body.accessToken).toEqual(expect.any(String));
      expect(loginRes.body.user).toMatchObject({
        id: res.body.id,
        email,
        role: 'ENTRENADOR',
        estado: 'activo',
      });
      expect(loginRes.body.user).not.toHaveProperty('password_hash');
    });
  });

  describe('Escenario 2: Rechazo por falta de permisos de rol', () => {
    it('rechaza con 403 cuando un cliente autenticado intenta registrar un entrenador', async () => {
      const cliente = await fx.createCliente('activo');
      const clienteToken = await fx.login(cliente.email);

      const res = await fx
        .http()
        .post('/users/entrenadores')
        .set({ Authorization: `Bearer ${clienteToken}` })
        .send({
          nombre: 'Coach',
          apellido: 'Prohibido',
          dni: '36111222',
          email: fx.email('hu005-forbidden'),
          password: PASSWORD,
        })
        .expect(403);

      const mensaje = String(res.body.message ?? res.body.error ?? '');
      expect(mensaje.toLowerCase()).toContain('permisos');
    });
  });

  describe('Escenario 3: Rechazo por usuario no autenticado (E15)', () => {
    it('rechaza con 401 cuando no se envía token de autenticación', async () => {
      await fx
        .http()
        .post('/users/entrenadores')
        .send({
          nombre: 'Coach',
          apellido: 'SinToken',
          dni: '36111223',
          email: fx.email('hu005-no-auth'),
          password: PASSWORD,
        })
        .expect(401);
    });

    it('rechaza con 401 cuando el token es inválido', async () => {
      await fx
        .http()
        .post('/users/entrenadores')
        .set('Authorization', 'Bearer token-invalido')
        .send({
          nombre: 'Coach',
          apellido: 'TokenInvalido',
          dni: '36111224',
          email: fx.email('hu005-bad-token'),
          password: PASSWORD,
        })
        .expect(401);
    });
  });

  describe('Escenario 4: Rechazo por email duplicado (E17)', () => {
    it('rechaza con 409, informa que el email ya está registrado y no crea duplicado', async () => {
      const existente = await fx.createCliente('activo');

      const res = await fx
        .http()
        .post('/users/entrenadores')
        .set(entrenadorAuth())
        .send({
          nombre: 'Sofia',
          apellido: 'Duplicada',
          dni: '36111225',
          email: existente.email,
          password: PASSWORD,
        })
        .expect(409);

      const mensaje = Array.isArray(res.body.message)
        ? res.body.message.join(' ')
        : String(res.body.message ?? res.body.error ?? '');
      expect(mensaje.toLowerCase()).toContain('registrado');

      const countRows: Array<{ total: string }> = await dataSource.query(
        `SELECT COUNT(*)::text AS total FROM "public"."user" WHERE email = $1`,
        [existente.email],
      );
      expect(Number(countRows[0].total)).toBe(1);
    });
  });

  describe('Escenario 5: Rechazo por datos obligatorios faltantes o formato inválido', () => {
    it('rechaza con 400 cuando faltan campos obligatorios', async () => {
      const res = await fx
        .http()
        .post('/users/entrenadores')
        .set(entrenadorAuth())
        .send({})
        .expect(400);

      expect(res.body.message).toEqual(
        expect.arrayContaining([
          'El correo electronico es obligatorio.',
          'El nombre es obligatorio.',
          'El apellido es obligatorio.',
          'El dni es obligatorio.',
          'La contrasena es obligatoria.',
        ]),
      );
    });

    it('rechaza con 400 cuando el email tiene formato inválido y no crea la cuenta', async () => {
      const emailInvalido = `coach-invalido-${fx.tag}`;

      await fx
        .http()
        .post('/users/entrenadores')
        .set(entrenadorAuth())
        .send({
          nombre: 'Martin',
          apellido: 'Coach',
          dni: '36111226',
          email: emailInvalido,
          password: PASSWORD,
        })
        .expect(400);

      const rows: Array<{ id: number }> = await dataSource.query(
        `SELECT id FROM "public"."user" WHERE email = $1`,
        [emailInvalido],
      );
      expect(rows).toHaveLength(0);
    });

    it('rechaza con 400 cuando el DNI no tiene 7 u 8 dígitos y no crea la cuenta', async () => {
      const email = fx.email('hu005-bad-dni');

      await fx
        .http()
        .post('/users/entrenadores')
        .set(entrenadorAuth())
        .send({
          nombre: 'Martin',
          apellido: 'Coach',
          dni: '123',
          email,
          password: PASSWORD,
        })
        .expect(400);

      const rows: Array<{ id: number }> = await dataSource.query(
        `SELECT id FROM "public"."user" WHERE email = $1`,
        [email],
      );
      expect(rows).toHaveLength(0);
    });
  });

  describe('Escenario 6: Protección ante caracteres no permitidos (SQLi / XSS)', () => {
    it('rechaza con 400 una sentencia SQL en el campo email sin exponer detalles técnicos ni dañar la BD', async () => {
      const res = await fx
        .http()
        .post('/users/entrenadores')
        .set(entrenadorAuth())
        .send({
          nombre: 'Martin',
          apellido: 'Coach',
          dni: '36111227',
          email: "coach@mail.com'; DROP TABLE entrenadores;--",
          password: PASSWORD,
        })
        .expect(400);

      const cuerpo = JSON.stringify(res.body);
      expect(cuerpo).not.toMatch(/QueryFailedError|syntax error|stack/i);

      await fx.http().get('/users').set(entrenadorAuth()).expect(200);
    });

    it('rechaza con 400 caracteres no permitidos (SQLi/XSS) en nombre y apellido sin exponer detalles técnicos', async () => {
      const email = fx.email('hu005-xss');
      const res = await fx
        .http()
        .post('/users/entrenadores')
        .set(entrenadorAuth())
        .send({
          nombre: "' OR 1=1 -- <script>alert('xss')</script>",
          apellido: '<img src=x onerror=alert(1)>',
          dni: '36111228',
          email,
          password: PASSWORD,
        })
        .expect(400);

      const cuerpo = JSON.stringify(res.body);
      expect(cuerpo).not.toMatch(/QueryFailedError|syntax error|stack/i);

      const rows: Array<{ id: number }> = await dataSource.query(
        `SELECT id FROM "public"."user" WHERE email = $1`,
        [email],
      );
      expect(rows).toHaveLength(0);
    });
  });
});
