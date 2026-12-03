import { INestApplication } from '@nestjs/common';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { createTestApp, Fixtures } from './support/test-app';
import { PLANES_QUERY, type PlanesQuery } from '../src/contexts/planes';

// CU6 / HU-006: crear y asignar un plan a un cliente (POST /planes).
describe('Crear y asignar plan, CU6 (e2e)', () => {
  let app: INestApplication<App>;
  let fx: Fixtures;
  let adminToken: string;
  let sentadilla: number;
  let nombreSentadilla: string;
  let pressBanca: number;

  beforeAll(async () => {
    app = await createTestApp();
    fx = new Fixtures(app);
    adminToken = await fx.entrenadorToken();
    const grupo = await fx.createGrupo(adminToken);
    const ejercicio = await fx.createEjercicio(adminToken, grupo.id);
    sentadilla = ejercicio.id;
    nombreSentadilla = ejercicio.nombre;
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

  it('PlanesQuery (para CU8): devuelve el plan vigente del cliente, o null si no tiene (E13)', async () => {
    const planesQuery = app.get<PlanesQuery>(PLANES_QUERY);
    const cliente = await fx.createCliente('activo');
    expect(await planesQuery.buscarPlanVigente(cliente.id)).toBeNull();

    const anterior = await crear(body(cliente.id)).expect(201);
    const nuevo = await crear(body(cliente.id)).expect(201);

    const vigente = await planesQuery.buscarPlanVigente(cliente.id);
    expect(vigente).toEqual({
      planId: nuevo.body.id,
      nombre: nuevo.body.nombre,
      cantidadDias: 2,
      dias: [
        {
          numeroDia: 1,
          ejercicios: [
            {
              ejercicioId: sentadilla,
              series: 4,
              repeticiones: 8,
              cargaKg: 60,
            },
          ],
        },
        {
          numeroDia: 2,
          ejercicios: [
            {
              ejercicioId: pressBanca,
              series: 4,
              repeticiones: 8,
              cargaKg: null,
            },
          ],
        },
      ],
    });
    expect(vigente?.planId).not.toBe(anterior.body.id);
  });

  it('R10 con concurrencia: asignaciones simultaneas al mismo cliente no fallan y dejan un solo VIGENTE', async () => {
    const cliente = await fx.createCliente('activo');

    const respuestas = await Promise.all(
      Array.from({ length: 10 }, () => crear(body(cliente.id))),
    );

    expect(respuestas.map((r) => r.status)).toEqual(Array(10).fill(201));
    const estados = await estadosDelCliente(cliente.id);
    expect(estados).toHaveLength(10);
    expect(estados.filter((e) => e.estado === 'VIGENTE')).toHaveLength(1);
    // Cada plan creado quedo asignado (ninguno quedo suelto).
    expect(new Set(estados.map((e) => e.plan_id))).toEqual(
      new Set(respuestas.map((r) => String(r.body.id))),
    );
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

    const res = await crear(payload).expect(400);
    // El catalogo guarda los nombres en mayusculas.
    expect(res.body).toEqual({
      message: `El ejercicio "${nombreSentadilla.toUpperCase()}" ya está en el plan.`,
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
      .expect(403)
      .expect({
        message: 'No tenés permiso para crear planes.',
        error: 'Forbidden',
        statusCode: 403,
      });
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

  describe('R4: dias del plan frente a los dias por semana del cliente', () => {
    // Plan de 4 dias, con un ejercicio distinto por dia (R6).
    let ejerciciosCuatroDias: number[];

    beforeAll(async () => {
      const grupo = await fx.createGrupo(adminToken);
      const extra1 = (await fx.createEjercicio(adminToken, grupo.id)).id;
      const extra2 = (await fx.createEjercicio(adminToken, grupo.id)).id;
      ejerciciosCuatroDias = [sentadilla, pressBanca, extra1, extra2];
    });

    const cuatroDias = (clienteId: number) => ({
      cliente_id: clienteId,
      nombre: fx.unique('e2e 4 dias'),
      dias: ejerciciosCuatroDias.map((ejercicioId, i) => ({
        numero_dia: i + 1,
        ejercicios: [{ ejercicio_id: ejercicioId, series: 4, repeticiones: 8 }],
      })),
    });

    it('E3: a un cliente de 3 dias no se le crea un plan de 4 dias, y no se guarda nada', async () => {
      const tomas = await fx.createCliente('activo', 3);

      await crear(cuatroDias(tomas.id)).expect(400).expect({
        message: 'El plan tiene 4 dias y el cliente asiste 3 dias por semana.',
        error: 'Bad Request',
        statusCode: 400,
      });
      expect(await estadosDelCliente(tomas.id)).toEqual([]);
    });

    it('E1: a un cliente de 5 dias si se le crea un plan de 4 dias', async () => {
      const ana = await fx.createCliente('activo', 5);
      await crear(cuatroDias(ana.id)).expect(201);
    });

    it('E3: tampoco se le asigna una plantilla de 4 dias a un cliente de 3 dias', async () => {
      const tomas = await fx.createCliente('activo', 3);
      const nulos = [null, null, null];
      const plantilla = await fx
        .http()
        .post('/plan-entrenamiento')
        .set(admin())
        .send({
          nombre: fx.unique('e2e plantilla 4 dias'),
          cantidadDias: 4,
          ejercicios: [...ejerciciosCuatroDias.map((id) => [id]), ...nulos],
          repeticiones: [...ejerciciosCuatroDias.map(() => ['4x8']), ...nulos],
        })
        .expect(201);
      fx.trackPlan(plantilla.body.id);

      await fx
        .http()
        .patch(
          `/plan-entrenamiento/usuario/${tomas.id}/asignar/${plantilla.body.id}`,
        )
        .set(admin())
        .expect(400)
        .expect({
          message:
            'El plan tiene 4 dias y el cliente asiste 3 dias por semana.',
          error: 'Bad Request',
          statusCode: 400,
        });
    });

    it('un cliente sin dias por semana cargados no se valida contra R4 (DT-16)', async () => {
      const sinDato = await fx.createCliente('activo');
      await crear(cuatroDias(sinDato.id)).expect(201);
    });
  });
});
