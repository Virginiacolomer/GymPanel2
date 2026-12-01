import { INestApplication } from '@nestjs/common';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { createTestApp, Fixtures } from './support/test-app';

// CU6 / HU-006: crear y asignar un plan a un cliente (POST /planes).
describe('Crear y asignar plan, CU6 (e2e)', () => {
  let app: INestApplication<App>;
  let fx: Fixtures;
  let adminToken: string;
  let sentadilla: number;
  let pressBanca: number;

  beforeAll(async () => {
    app = await createTestApp();
    fx = new Fixtures(app);
    adminToken = await fx.adminToken();
    const grupo = await fx.createGrupo(adminToken);
    sentadilla = (await fx.createEjercicio(adminToken, grupo.id)).id;
    pressBanca = (await fx.createEjercicio(adminToken, grupo.id)).id;
  });

  afterAll(async () => {
    await fx.cleanup();
    await app.close();
  });

  const admin = () => ({ Authorization: `Bearer ${adminToken}` });

  interface EjercicioBody {
    ejercicio_id: number;
    series: number;
    repeticiones: number;
    carga_kg?: number;
  }

  const body = (
    clienteId: number,
    nombre = fx.unique('e2e cu6'),
  ): {
    cliente_id: number;
    nombre: string;
    dias: Array<{ numero_dia: number; ejercicios: EjercicioBody[] }>;
  } => ({
    cliente_id: clienteId,
    nombre,
    dias: [
      {
        numero_dia: 1,
        ejercicios: [
          {
            ejercicio_id: sentadilla,
            series: 4,
            repeticiones: 8,
            carga_kg: 60,
          },
        ],
      },
      {
        numero_dia: 2,
        ejercicios: [{ ejercicio_id: pressBanca, series: 4, repeticiones: 8 }],
      },
    ],
  });

  const crear = (payload: object) =>
    fx.http().post('/planes').set(admin()).send(payload);

  function estadosDelCliente(
    clienteId: number,
  ): Promise<Array<{ plan_id: string; estado: string }>> {
    return app
      .get(DataSource)
      .query(
        `SELECT plan_id, estado FROM "public"."asignacion_plan" WHERE cliente_id = $1 ORDER BY id`,
        [clienteId],
      );
  }

  it('E1: crea el plan, lo deja VIGENTE y el cliente lo ve en su perfil', async () => {
    const cliente = await fx.createCliente('activo');
    const nombre = fx.unique('e2e hipertrofia');

    const res = await crear(body(cliente.id, nombre)).expect(201);

    expect(res.body).toEqual({
      id: expect.any(Number),
      cliente_id: cliente.id,
      nombre,
      descripcion: null,
      estado: 'VIGENTE',
      dias: [
        {
          numero_dia: 1,
          ejercicios: [
            {
              ejercicio_id: sentadilla,
              series: 4,
              repeticiones: 8,
              carga_kg: 60,
            },
          ],
        },
        {
          numero_dia: 2,
          ejercicios: [
            {
              ejercicio_id: pressBanca,
              series: 4,
              repeticiones: 8,
              carga_kg: null,
            },
          ],
        },
      ],
    });

    const token = await fx.login(cliente.email);
    const mio = await fx
      .http()
      .get('/plan-entrenamiento/mio')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(mio.body).toMatchObject({
      planEntrenamientoId: String(res.body.id),
      plan: {
        nombre,
        tipo: 'editado',
        cantidadDias: 2,
        repeticiones: [['4x8 60 kg'], ['4x8'], null, null, null, null, null],
      },
    });
  });

  it('E16: el plan nuevo queda VIGENTE y el anterior pasa a REEMPLAZADO', async () => {
    const cliente = await fx.createCliente('activo');
    const fuerza = await crear(body(cliente.id)).expect(201);
    const nuevo = await crear(body(cliente.id)).expect(201);

    expect(await estadosDelCliente(cliente.id)).toEqual([
      { plan_id: String(fuerza.body.id), estado: 'REEMPLAZADO' },
      { plan_id: String(nuevo.body.id), estado: 'VIGENTE' },
    ]);
  });

  it('E5 / R6: rechaza el mismo ejercicio en el dia 1 y en el dia 2, sin guardar nada', async () => {
    const cliente = await fx.createCliente('activo');
    const payload = body(cliente.id);
    payload.dias[1].ejercicios[0].ejercicio_id = sentadilla;

    await crear(payload)
      .expect(400)
      .expect({
        message: `El ejercicio con id ${sentadilla} ya esta en el plan.`,
        error: 'Bad Request',
        statusCode: 400,
      });
    expect(await estadosDelCliente(cliente.id)).toEqual([]);
  });

  it('E7 / R3: un cliente no puede crear planes (403)', async () => {
    const cliente = await fx.createCliente('activo');
    const token = await fx.login(cliente.email);

    await fx
      .http()
      .post('/planes')
      .set('Authorization', `Bearer ${token}`)
      .send(body(cliente.id))
      .expect(403);
    expect(await estadosDelCliente(cliente.id)).toEqual([]);
  });

  it('E15: sin token se rechaza (401)', () => {
    return fx.http().post('/planes').send(body(1)).expect(401);
  });

  it('CA-006.6: no se asigna plan a un cliente CREADO y no se guarda nada', async () => {
    const cliente = await fx.createCliente('creado');

    await crear(body(cliente.id)).expect(400).expect({
      message: 'El cliente debe estar activo para recibir un plan.',
      error: 'Bad Request',
      statusCode: 400,
    });
    expect(await estadosDelCliente(cliente.id)).toEqual([]);
  });

  it('404 si el cliente no existe', () => {
    return crear(body(999999999)).expect(404).expect({
      message: 'No se encontro el usuario con id 999999999',
      error: 'Not Found',
      statusCode: 404,
    });
  });

  it('400 con los mensajes de validacion del contrato', async () => {
    const cliente = await fx.createCliente('activo');
    const payload = body(cliente.id);
    payload.dias[0].ejercicios[0].series = 0;
    payload.dias[0].ejercicios[0].carga_kg = -5;

    const res = await crear(payload).expect(400);
    expect(res.body.message).toEqual(
      expect.arrayContaining([
        'dias.0.ejercicios.0.Las series deben ser al menos 1.',
        'dias.0.ejercicios.0.La carga_kg no puede ser negativa.',
      ]),
    );
  });

  it('400 si los dias no se numeran desde 1 sin saltos', async () => {
    const cliente = await fx.createCliente('activo');
    const payload = body(cliente.id);
    payload.dias[1].numero_dia = 3;

    await crear(payload).expect(400).expect({
      message:
        'Los dias del plan deben numerarse desde 1 y sin saltos ni repetidos.',
      error: 'Bad Request',
      statusCode: 400,
    });
  });

  it.todo(
    'E3 / R4: rechaza un plan con mas dias que los dias por semana del cliente (falta dias_semana del cliente, CU4)',
  );
});
