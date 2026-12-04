import { INestApplication } from '@nestjs/common';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { createTestApp, Fixtures } from './support/test-app';

// CU8 (HU-008): Registrar Sesion de Entrenamiento (E2, E10, E11, E13, E15, E18).
describe('Sesiones de entrenamiento - CU8 (e2e)', () => {
  let app: INestApplication<App>;
  let fx: Fixtures;
  let dataSource: DataSource;
  let adminToken: string;
  let ejercicioDia1A: { id: number; nombre: string };
  let ejercicioDia1B: { id: number; nombre: string };
  let ejercicioDia2: { id: number; nombre: string };

  beforeAll(async () => {
    app = await createTestApp();
    fx = new Fixtures(app);
    dataSource = app.get(DataSource);
    adminToken = await fx.entrenadorToken();

    const grupo = await fx.createGrupo(adminToken);
    ejercicioDia1A = await fx.createEjercicio(adminToken, grupo.id);
    ejercicioDia1B = await fx.createEjercicio(adminToken, grupo.id);
    ejercicioDia2 = await fx.createEjercicio(adminToken, grupo.id);
  });

  afterAll(async () => {
    await fx.cleanup();
    await app.close();
  });

  const auth = (token = adminToken) => ({ Authorization: `Bearer ${token}` });

  async function asignarPlanVigente(clienteId: number): Promise<number> {
    const res = await fx
      .http()
      .post('/planes')
      .set(auth())
      .send({
        cliente_id: clienteId,
        nombre: fx.unique('e2e plan cu8'),
        descripcion: 'Plan de prueba para CU8',
        dias: [
          {
            numero_dia: 1,
            ejercicios: [
              {
                ejercicio_id: ejercicioDia1A.id,
                series: 4,
                repeticiones: 8,
                carga_kg: 60,
              },
              {
                ejercicio_id: ejercicioDia1B.id,
                series: 3,
                repeticiones: 12,
                carga_kg: null,
              },
            ],
          },
          {
            numero_dia: 2,
            ejercicios: [
              {
                ejercicio_id: ejercicioDia2.id,
                series: 3,
                repeticiones: 10,
                carga_kg: 40,
              },
            ],
          },
        ],
      })
      .expect(201);

    const planId = (res.body as { id: number }).id;
    fx.trackPlan(planId);
    return planId;
  }

  describe('GET /sesiones/plan-vigente', () => {
    it('devuelve el plan vigente del cliente con nombres y prescripciones', async () => {
      const cliente = await fx.createCliente('activo');
      const planId = await asignarPlanVigente(cliente.id);
      const token = await fx.login(cliente.email);

      const res = await fx
        .http()
        .get('/sesiones/plan-vigente')
        .set(auth(token))
        .expect(200);

      expect(res.body).toEqual({
        plan_id: planId,
        nombre: expect.any(String),
        cantidad_dias: 2,
        dias: [
          {
            numero_dia: 1,
            ejercicios: [
              {
                ejercicio_id: ejercicioDia1A.id,
                nombre: ejercicioDia1A.nombre,
                series: 4,
                repeticiones: 8,
                carga_kg: 60,
              },
              {
                ejercicio_id: ejercicioDia1B.id,
                nombre: ejercicioDia1B.nombre,
                series: 3,
                repeticiones: 12,
                carga_kg: null,
              },
            ],
          },
          {
            numero_dia: 2,
            ejercicios: [
              {
                ejercicio_id: ejercicioDia2.id,
                nombre: ejercicioDia2.nombre,
                series: 3,
                repeticiones: 10,
                carga_kg: 40,
              },
            ],
          },
        ],
      });
    });

    it('E13: devuelve 400 si el cliente no tiene plan vigente', async () => {
      const cliente = await fx.createCliente('activo');
      const token = await fx.login(cliente.email);

      const res = await fx
        .http()
        .get('/sesiones/plan-vigente')
        .set(auth(token))
        .expect(400);

      expect(res.body.message).toBe('No tenés un plan asignado.');
    });

    it('E15 / CA-008.4: 401 sin token y 403 para entrenador', async () => {
      await fx.http().get('/sesiones/plan-vigente').expect(401);
      await fx.http().get('/sesiones/plan-vigente').set(auth()).expect(403);
    });
  });

  describe('POST /sesiones', () => {
    it('E2 / CA-008.1 / CA-008.3 / CA-008.8: registra sesión completa con fecha del servidor y la persiste', async () => {
      const cliente = await fx.createCliente('activo');
      const planId = await asignarPlanVigente(cliente.id);
      const token = await fx.login(cliente.email);

      const antes = Date.now();
      const res = await fx
        .http()
        .post('/sesiones')
        .set(auth(token))
        .send({
          dia_plan: 1,
          ejercicios: [
            {
              ejercicio_id: ejercicioDia1A.id,
              series: 4,
              repeticiones: 8,
              carga_kg: 62.5,
            },
            {
              ejercicio_id: ejercicioDia1B.id,
              series: 3,
              repeticiones: 12,
              carga_kg: null,
            },
          ],
        })
        .expect(201);
      const despues = Date.now();

      const body = res.body as {
        id: number;
        cliente_id: number;
        plan_id: number;
        dia_plan: number;
        fecha: string;
        ejercicios: Array<Record<string, unknown>>;
      };

      expect(body.id).toBeGreaterThan(0);
      expect(body.cliente_id).toBe(cliente.id);
      expect(body.plan_id).toBe(planId);
      expect(body.dia_plan).toBe(1);
      expect(Date.parse(body.fecha)).toBeGreaterThanOrEqual(antes - 5000);
      expect(Date.parse(body.fecha)).toBeLessThanOrEqual(despues + 5000);
      expect(body.ejercicios).toEqual([
        {
          ejercicio_id: ejercicioDia1A.id,
          series: 4,
          repeticiones: 8,
          carga_kg: 62.5,
        },
        {
          ejercicio_id: ejercicioDia1B.id,
          series: 3,
          repeticiones: 12,
          carga_kg: null,
        },
      ]);

      const detalles: Array<{ count: string }> = await dataSource.query(
        `SELECT COUNT(*)::text AS count
         FROM "public"."sesion_ejercicio_realizado"
         WHERE sesion_id = $1`,
        [body.id],
      );
      expect(Number(detalles[0].count)).toBe(2);
    });

    it('decisiones 1A y 2A: permite sesión parcial y más de una sesión del mismo día', async () => {
      const cliente = await fx.createCliente('activo');
      await asignarPlanVigente(cliente.id);
      const token = await fx.login(cliente.email);

      const primera = await fx
        .http()
        .post('/sesiones')
        .set(auth(token))
        .send({
          dia_plan: 1,
          ejercicios: [
            {
              ejercicio_id: ejercicioDia1A.id,
              series: 4,
              repeticiones: 8,
              carga_kg: 60,
            },
          ],
        })
        .expect(201);

      const segunda = await fx
        .http()
        .post('/sesiones')
        .set(auth(token))
        .send({
          dia_plan: 1,
          ejercicios: [
            {
              ejercicio_id: ejercicioDia1B.id,
              series: 3,
              repeticiones: 10,
            },
          ],
        })
        .expect(201);

      expect(primera.body.id).not.toBe(segunda.body.id);
      expect(segunda.body.ejercicios[0].carga_kg).toBeNull();
    });

    it('E13 / CA-008.2: 400 si el cliente no tiene plan asignado', async () => {
      const cliente = await fx.createCliente('activo');
      const token = await fx.login(cliente.email);

      const res = await fx
        .http()
        .post('/sesiones')
        .set(auth(token))
        .send({
          dia_plan: 1,
          ejercicios: [
            {
              ejercicio_id: ejercicioDia1A.id,
              series: 4,
              repeticiones: 8,
              carga_kg: 60,
            },
          ],
        })
        .expect(400);

      expect(res.body.message).toBe('No tenés un plan asignado.');
    });

    it('CA-008.4: 403 si intenta registrar sesión para otro cliente o si lo llama un entrenador', async () => {
      const clienteA = await fx.createCliente('activo');
      const clienteB = await fx.createCliente('activo');
      await asignarPlanVigente(clienteA.id);
      const tokenA = await fx.login(clienteA.email);

      const ajeno = await fx
        .http()
        .post('/sesiones')
        .set(auth(tokenA))
        .send({
          cliente_id: clienteB.id,
          dia_plan: 1,
          ejercicios: [
            {
              ejercicio_id: ejercicioDia1A.id,
              series: 4,
              repeticiones: 8,
              carga_kg: 60,
            },
          ],
        })
        .expect(403);
      expect(ajeno.body.message).toBe(
        'No tenés permiso para registrar sesiones de otro cliente.',
      );

      await fx
        .http()
        .post('/sesiones')
        .set(auth())
        .send({
          dia_plan: 1,
          ejercicios: [
            {
              ejercicio_id: ejercicioDia1A.id,
              series: 4,
              repeticiones: 8,
              carga_kg: 60,
            },
          ],
        })
        .expect(403);
    });

    it('CA-008.5 y CA-008.6: 400 ante día inválido, ejercicio fuera del día, duplicado o datos numéricos inválidos', async () => {
      const cliente = await fx.createCliente('activo');
      await asignarPlanVigente(cliente.id);
      const token = await fx.login(cliente.email);

      // Dia que no existe en el plan (solo tiene dias 1 y 2).
      await fx
        .http()
        .post('/sesiones')
        .set(auth(token))
        .send({
          dia_plan: 3,
          ejercicios: [
            {
              ejercicio_id: ejercicioDia1A.id,
              series: 4,
              repeticiones: 8,
              carga_kg: 60,
            },
          ],
        })
        .expect(400);

      // Ejercicio del dia 2 enviado en dia 1.
      await fx
        .http()
        .post('/sesiones')
        .set(auth(token))
        .send({
          dia_plan: 1,
          ejercicios: [
            {
              ejercicio_id: ejercicioDia2.id,
              series: 4,
              repeticiones: 8,
              carga_kg: 40,
            },
          ],
        })
        .expect(400);

      // Ejercicio duplicado dentro de la misma sesion.
      await fx
        .http()
        .post('/sesiones')
        .set(auth(token))
        .send({
          dia_plan: 1,
          ejercicios: [
            {
              ejercicio_id: ejercicioDia1A.id,
              series: 4,
              repeticiones: 8,
              carga_kg: 60,
            },
            {
              ejercicio_id: ejercicioDia1A.id,
              series: 3,
              repeticiones: 8,
              carga_kg: 60,
            },
          ],
        })
        .expect(400);

      // Lista vacia.
      await fx
        .http()
        .post('/sesiones')
        .set(auth(token))
        .send({
          dia_plan: 1,
          ejercicios: [],
        })
        .expect(400);

      // Carga negativa y series/repeticiones <= 0.
      await fx
        .http()
        .post('/sesiones')
        .set(auth(token))
        .send({
          dia_plan: 1,
          ejercicios: [
            {
              ejercicio_id: ejercicioDia1A.id,
              series: 0,
              repeticiones: -1,
              carga_kg: -10,
            },
          ],
        })
        .expect(400);
    });

    it('E15 / E11: 401 sin token y 403 para cliente dado de baja con token previo', async () => {
      await fx
        .http()
        .post('/sesiones')
        .send({
          dia_plan: 1,
          ejercicios: [
            {
              ejercicio_id: ejercicioDia1A.id,
              series: 4,
              repeticiones: 8,
              carga_kg: 60,
            },
          ],
        })
        .expect(401);

      const cliente = await fx.createCliente('activo');
      await asignarPlanVigente(cliente.id);
      const token = await fx.login(cliente.email);

      await fx
        .http()
        .patch(`/users/${cliente.id}/estado`)
        .set(auth())
        .send({ estado: 'baja' })
        .expect(200);

      const res = await fx
        .http()
        .post('/sesiones')
        .set(auth(token))
        .send({
          dia_plan: 1,
          ejercicios: [
            {
              ejercicio_id: ejercicioDia1A.id,
              series: 4,
              repeticiones: 8,
              carga_kg: 60,
            },
          ],
        })
        .expect(403);

      expect(res.body.message).toBe('El cliente esta dado de baja.');
    });
  });

  describe('Inmutabilidad de sesiones (E10 / R7 / CA-008.10 / decisión 3A)', () => {
    it('rechaza PUT, PATCH y DELETE con 403 tanto para entrenador como para cliente sin alterar la base', async () => {
      const cliente = await fx.createCliente('activo');
      await asignarPlanVigente(cliente.id);
      const tokenCliente = await fx.login(cliente.email);

      const creada = await fx
        .http()
        .post('/sesiones')
        .set(auth(tokenCliente))
        .send({
          dia_plan: 1,
          ejercicios: [
            {
              ejercicio_id: ejercicioDia1A.id,
              series: 4,
              repeticiones: 8,
              carga_kg: 60,
            },
          ],
        })
        .expect(201);

      const sesionId = (creada.body as { id: number }).id;

      await fx.http().patch(`/sesiones/${sesionId}`).send({}).expect(401);

      for (const token of [adminToken, tokenCliente]) {
        const putRes = await fx
          .http()
          .put(`/sesiones/${sesionId}`)
          .set(auth(token))
          .send({ dia_plan: 2 })
          .expect(403);
        expect(putRes.body.message).toBe(
          'No podés modificar sesiones de clientes.',
        );

        const patchRes = await fx
          .http()
          .patch(`/sesiones/${sesionId}`)
          .set(auth(token))
          .send({ ejercicios: [] })
          .expect(403);
        expect(patchRes.body.message).toBe(
          'No podés modificar sesiones de clientes.',
        );

        const delRes = await fx
          .http()
          .delete(`/sesiones/${sesionId}`)
          .set(auth(token))
          .expect(403);
        expect(delRes.body.message).toBe(
          'No podés modificar sesiones de clientes.',
        );
      }

      const filas: Array<{ numero_dia: number; carga_kg: string }> =
        await dataSource.query(
          `SELECT s.numero_dia, d.carga_kg
           FROM "public"."sesion_entrenamiento" s
           JOIN "public"."sesion_ejercicio_realizado" d ON d.sesion_id = s.id
           WHERE s.id = $1`,
          [sesionId],
        );

      expect(filas).toHaveLength(1);
      expect(Number(filas[0].numero_dia)).toBe(1);
      expect(Number(filas[0].carga_kg)).toBe(60);
    });
  });
});
