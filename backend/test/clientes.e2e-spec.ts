import { INestApplication } from '@nestjs/common';
import { App } from 'supertest/types';
import { createTestApp, Fixtures, PASSWORD } from './support/test-app';

// CU3 (consultar clientes) y ciclo de estado del cliente:
// CREADO -> ACTIVO -> BAJA -> ACTIVO (R8, R9, E11, E18).
describe('Clientes y ciclo de estado (e2e)', () => {
  let app: INestApplication<App>;
  let fx: Fixtures;
  let entrenadorToken: string;

  beforeAll(async () => {
    app = await createTestApp();
    fx = new Fixtures(app);
    entrenadorToken = await fx.entrenadorToken();
  });

  afterAll(async () => {
    await fx.cleanup();
    await app.close();
  });

  const auth = (token = entrenadorToken) => ({
    Authorization: `Bearer ${token}`,
  });

  const cambiarEstado = (id: number, estado: string) =>
    fx.http().patch(`/users/${id}/estado`).set(auth()).send({ estado });

  describe('GET /clientes (CU3)', () => {
    it('lista solo clientes, con su estado y sin datos sensibles', async () => {
      const creado = await fx.createCliente('creado');
      const activo = await fx.createCliente('activo');

      const res = await fx.http().get('/clientes').set(auth()).expect(200);
      const lista = res.body as Array<Record<string, unknown>>;

      expect(lista.find((c) => c.id === creado.id)).toEqual({
        id: creado.id,
        nombre: 'Prueba',
        apellido: 'Cliente',
        dni: '12345678',
        email: creado.email,
        estado: 'creado',
        dias_semana: null,
      });
      expect(lista.find((c) => c.id === activo.id)).toMatchObject({
        estado: 'activo',
      });
      expect(lista.every((c) => !('role' in c))).toBe(true);
      expect(lista.every((c) => !('password_hash' in c))).toBe(true);
    });

    it('CU4 / R5: muestra los dias por semana con los que se registro el cliente', async () => {
      const ana = await fx.createCliente('activo', 5);

      const res = await fx.http().get('/clientes').set(auth()).expect(200);
      const lista = res.body as Array<Record<string, unknown>>;

      expect(lista.find((c) => c.id === ana.id)).toMatchObject({
        dias_semana: 5,
      });
    });

    it('E4 / R5: el registro rechaza dias por semana distintos de 3 o 5', async () => {
      const res = await fx
        .http()
        .post('/users')
        .send({
          email: fx.email('cliente'),
          nombre: 'Prueba',
          apellido: 'Cliente',
          dni: '12345678',
          password: PASSWORD,
          dias_semana: 4,
        })
        .expect(400);
      expect(res.body.message).toEqual([
        'Los dias por semana deben ser 3 o 5.',
      ]);
    });

    it('filtra por estado', async () => {
      const activo = await fx.createCliente('activo');
      const deBaja = await fx.createCliente('activo');
      await cambiarEstado(deBaja.id, 'baja').expect(200);

      const res = await fx
        .http()
        .get('/clientes?estado=baja')
        .set(auth())
        .expect(200);
      const lista = res.body as Array<{ id: number; estado: string }>;

      expect(lista.every((c) => c.estado === 'baja')).toBe(true);
      expect(lista.some((c) => c.id === deBaja.id)).toBe(true);
      expect(lista.some((c) => c.id === activo.id)).toBe(false);
    });

    it('400 si el filtro de estado no existe', async () => {
      const res = await fx
        .http()
        .get('/clientes?estado=inactivo')
        .set(auth())
        .expect(400);
      expect(res.body.message).toEqual([
        'El estado debe ser creado, activo o baja.',
      ]);
    });

    it('401 sin token y 403 para un cliente', async () => {
      await fx.http().get('/clientes').expect(401);
      const cliente = await fx.createCliente('activo');
      const token = await fx.login(cliente.email);
      await fx.http().get('/clientes').set(auth(token)).expect(403);
    });
  });

  describe('transiciones de estado', () => {
    it('da de baja a un cliente activo y luego lo reactiva', async () => {
      const cliente = await fx.createCliente('activo');
      await cambiarEstado(cliente.id, 'baja')
        .expect(200)
        .expect((res) => expect(res.body.estado).toBe('baja'));
      await cambiarEstado(cliente.id, 'activo')
        .expect(200)
        .expect((res) => expect(res.body.estado).toBe('activo'));
    });

    it('400 si se intenta dar de baja a un cliente que no fue activado', async () => {
      const cliente = await fx.createCliente('creado');
      const res = await cambiarEstado(cliente.id, 'baja').expect(400);
      expect(res.body.message).toBe(
        'No se puede pasar un cliente de creado a baja.',
      );
    });

    it('400 si se intenta volver un cliente a creado', async () => {
      const cliente = await fx.createCliente('activo');
      await cambiarEstado(cliente.id, 'creado').expect(400);
    });
  });

  describe('bloqueo de clientes dados de baja (R8)', () => {
    it('un cliente dado de baja no puede iniciar sesion', async () => {
      const cliente = await fx.createCliente('activo');
      await cambiarEstado(cliente.id, 'baja').expect(200);

      const res = await fx
        .http()
        .post('/auth/login')
        .send({ email: cliente.email, password: PASSWORD })
        .expect(403);
      expect(res.body.message).toBe('El cliente esta dado de baja.');
    });

    it('si lo dan de baja con la sesion abierta, el siguiente request da 403 (E11)', async () => {
      const cliente = await fx.createCliente('activo');
      const token = await fx.login(cliente.email);
      await fx
        .http()
        .get('/plan-entrenamiento/mio')
        .set(auth(token))
        .expect(200);

      await cambiarEstado(cliente.id, 'baja').expect(200);

      const res = await fx
        .http()
        .get('/plan-entrenamiento/mio')
        .set(auth(token))
        .expect(403);
      expect(res.body.message).toBe('El cliente esta dado de baja.');
    });

    it('al reactivarlo, el mismo token vuelve a funcionar', async () => {
      const cliente = await fx.createCliente('activo');
      const token = await fx.login(cliente.email);
      await cambiarEstado(cliente.id, 'baja').expect(200);
      await cambiarEstado(cliente.id, 'activo').expect(200);
      await fx
        .http()
        .get('/plan-entrenamiento/mio')
        .set(auth(token))
        .expect(200);
    });

    it('401 si el usuario del token ya no existe', async () => {
      const cliente = await fx.createCliente('activo');
      const token = await fx.login(cliente.email);
      await fx.http().delete(`/users/${cliente.id}`).set(auth()).expect(200);
      await fx
        .http()
        .get('/plan-entrenamiento/mio')
        .set(auth(token))
        .expect(401);
    });
  });
});
