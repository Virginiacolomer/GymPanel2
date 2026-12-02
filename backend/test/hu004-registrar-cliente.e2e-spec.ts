import { INestApplication } from '@nestjs/common';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { createTestApp, Fixtures, PASSWORD } from './support/test-app';

describe('HU-004: Registrar cliente (CU4) (e2e - TDD)', () => {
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

  describe('Escenario 1: Registro exitoso de un nuevo cliente', () => {
    it('crea el cliente en estado CREADO (201), guarda contraseña hasheada, no la expone y aparece en pendientes', async () => {
      const email = fx.email('hu004-ok');

      const res = await fx
        .http()
        .post('/users')
        .send({
          nombre: 'Tomas',
          apellido: 'Ferreyra',
          dni: '38123456',
          email: email.toUpperCase(),
          password: PASSWORD,
        })
        .expect(201);

      fx.trackUser(res.body.id);

      expect(res.body).toEqual({
        id: expect.any(Number),
        nombre: 'Tomas',
        apellido: 'Ferreyra',
        dni: '38123456',
        email,
        role: 'CLIENTE',
        estado: 'creado',
        planEntrenamientoId: null,
      });
      expect(res.body).not.toHaveProperty('password');
      expect(res.body).not.toHaveProperty('passwordHash');
      expect(res.body).not.toHaveProperty('password_hash');

      // CA5: La contraseña se almacena únicamente como hash (nunca en texto plano).
      const rows: Array<{ password_hash: string }> = await dataSource.query(
        `SELECT password_hash FROM "public"."user" WHERE id = $1`,
        [res.body.id],
      );
      expect(rows).toHaveLength(1);
      expect(rows[0].password_hash).not.toBe(PASSWORD);
      expect(rows[0].password_hash).toMatch(/^\$2[aby]\$/);

      // CA1: El cliente aparece en el listado de clientes pendientes de activación.
      const pendientes = await fx
        .http()
        .get('/users/pendientes')
        .set(entrenadorAuth())
        .expect(200);

      expect(pendientes.body).toContainEqual({
        id: res.body.id,
        nombre: 'Tomas',
        apellido: 'Ferreyra',
        dni: '38123456',
        estado: 'creado',
      });
    });
  });

  describe('Escenario 2: Rechazo por email duplicado (E17)', () => {
    it('rechaza con 409, informa que el email ya está registrado y no crea duplicado', async () => {
      const existente = await fx.createCliente('creado');

      const res = await fx
        .http()
        .post('/users')
        .send({
          nombre: 'Otro',
          apellido: 'Cliente',
          dni: '40111222',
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

  describe('Escenario 3: Rechazo por datos obligatorios faltantes o formato inválido', () => {
    it('rechaza con 400 cuando faltan campos obligatorios', async () => {
      const res = await fx.http().post('/users').send({}).expect(400);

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

    it('rechaza con 400 cuando el email tiene formato inválido y no crea el cliente', async () => {
      const emailInvalido = `invalido-${fx.tag}`;

      const res = await fx
        .http()
        .post('/users')
        .send({
          nombre: 'Ana',
          apellido: 'Lopez',
          dni: '35123456',
          email: emailInvalido,
          password: PASSWORD,
        })
        .expect(400);

      expect(res.body.message).toEqual(
        expect.arrayContaining(['Ingresa un correo electronico valido.']),
      );

      const rows: Array<{ id: number }> = await dataSource.query(
        `SELECT id FROM "public"."user" WHERE email = $1`,
        [emailInvalido],
      );
      expect(rows).toHaveLength(0);
    });

    it('rechaza con 400 cuando el DNI no tiene 7 u 8 dígitos y no crea el cliente', async () => {
      const email = fx.email('hu004-bad-dni');

      await fx
        .http()
        .post('/users')
        .send({
          nombre: 'Ana',
          apellido: 'Lopez',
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

  describe('Escenario 4: Restricción de cliente en estado CREADO pendiente de activación', () => {
    it('impide el login y devuelve el mensaje exacto de pendiente de activación', async () => {
      const cliente = await fx.createCliente('creado');

      const res = await fx
        .http()
        .post('/auth/login')
        .send({ email: cliente.email, password: PASSWORD })
        .expect(403);

      expect(res.body.message).toBe(
        'Usuario pendiente de activación por un entrenador, consultar personalmente en el gimnasio',
      );
    });

    it('impide asignar un plan de entrenamiento a un cliente en estado CREADO', async () => {
      const cliente = await fx.createCliente('creado');
      const grupo = await fx.createGrupo(entrenadorToken);
      const ejercicio = await fx.createEjercicio(entrenadorToken, grupo.id);
      const planId = await fx.createPlan(entrenadorToken, ejercicio.id);

      await fx
        .http()
        .patch(`/plan-entrenamiento/usuario/${cliente.id}/asignar/${planId}`)
        .set(entrenadorAuth())
        .expect(400);

      const rows: Array<{ plan_entrenamiento_id: number | null }> =
        await dataSource.query(
          `SELECT plan_entrenamiento_id FROM "public"."user" WHERE id = $1`,
          [cliente.id],
        );
      expect(rows[0].plan_entrenamiento_id).toBeNull();
    });

    it.todo(
      'impide registrar una sesión de entrenamiento mientras el cliente permanezca en estado CREADO (pendiente de implementación del contexto sesiones)',
    );
  });

  describe('Escenario 5: Protección ante caracteres no permitidos (SQLi / XSS)', () => {
    it('rechaza con 400 una sentencia SQL en el campo email sin exponer detalles técnicos ni dañar la BD', async () => {
      const res = await fx
        .http()
        .post('/users')
        .send({
          nombre: 'Tomas',
          apellido: 'Ferreyra',
          dni: '38123456',
          email: "test@mail.com'; DROP TABLE clientes;--",
          password: PASSWORD,
        })
        .expect(400);

      const cuerpo = JSON.stringify(res.body);
      expect(cuerpo).not.toMatch(/QueryFailedError|syntax error|stack/i);

      // La tabla de usuarios sigue operativa tras el intento de inyección.
      await fx
        .http()
        .get('/users/pendientes')
        .set(entrenadorAuth())
        .expect(200);
    });

    it('rechaza con 400 caracteres no permitidos (SQLi/XSS) en nombre y apellido sin exponer detalles técnicos', async () => {
      const email = fx.email('hu004-xss');
      const res = await fx
        .http()
        .post('/users')
        .send({
          nombre: "' OR 1=1 -- <script>alert('xss')</script>",
          apellido: '<img src=x onerror=alert(1)>',
          dni: '38123456',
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
