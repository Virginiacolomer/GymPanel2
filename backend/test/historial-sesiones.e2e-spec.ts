import { INestApplication } from '@nestjs/common';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { createTestApp, Fixtures } from './support/test-app';

interface SesionHistorialDto {
  id: number;
  cliente_id: number;
  plan_id: number;
  dia_plan: number;
  fecha: string;
  ejercicios: {
    ejercicio_id: number;
    nombre: string;
    series: number;
    repeticiones: number;
    carga_kg: number | null;
  }[];
}

// CU9 (HU-009): Consultar historial de sesiones de entrenamiento
// Cubre CA-009.1 a CA-009.9, R7, R8, E9, E10, E12 corregido, E15.
describe('Historial de sesiones - CU9 (e2e)', () => {
  let app: INestApplication<App>;
  let fx: Fixtures;
  let dataSource: DataSource;
  let adminToken: string;
  let ejercicioDia1: { id: number; nombre: string };
  let ejercicioDia2: { id: number; nombre: string };

  beforeAll(async () => {
    app = await createTestApp();
    fx = new Fixtures(app);
    dataSource = app.get(DataSource);
    adminToken = await fx.entrenadorToken();

    const grupo = await fx.createGrupo(adminToken);
    ejercicioDia1 = await fx.createEjercicio(adminToken, grupo.id);
    ejercicioDia2 = await fx.createEjercicio(adminToken, grupo.id);
  });

  afterAll(async () => {
    await fx.cleanup();
    await app.close();
  });

  const auth = (token = adminToken) => ({ Authorization: `Bearer ${token}` });

  async function prepararClienteConSesiones() {
    const cliente = await fx.createCliente('activo');
    const planRes = await fx
      .http()
      .post('/planes')
      .set(auth())
      .send({
        cliente_id: cliente.id,
        nombre: fx.unique('e2e plan cu9'),
        dias: [
          {
            numero_dia: 1,
            ejercicios: [
              {
                ejercicio_id: ejercicioDia1.id,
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
                ejercicio_id: ejercicioDia2.id,
                series: 4,
                repeticiones: 8,
                carga_kg: 50,
              },
            ],
          },
        ],
      })
      .expect(201);
    fx.trackPlan((planRes.body as { id: number }).id);

    const token = await fx.login(cliente.email);

    const sesionAntigua = await fx
      .http()
      .post('/sesiones')
      .set(auth(token))
      .send({
        dia_plan: 1,
        ejercicios: [
          {
            ejercicio_id: ejercicioDia1.id,
            series: 4,
            repeticiones: 8,
            carga_kg: 62.5,
          },
        ],
      })
      .expect(201);

    const sesionReciente = await fx
      .http()
      .post('/sesiones')
      .set(auth(token))
      .send({
        dia_plan: 2,
        ejercicios: [
          {
            ejercicio_id: ejercicioDia2.id,
            series: 4,
            repeticiones: 8,
            carga_kg: 50,
          },
        ],
      })
      .expect(201);

    const idAntigua = (sesionAntigua.body as { id: number }).id;
    const idReciente = (sesionReciente.body as { id: number }).id;

    // Fechas controladas en BD para probar orden cronologico y filtro por rango.
    await dataSource.query(
      'UPDATE "public"."sesion_entrenamiento" SET fecha = $1 WHERE id = $2',
      ['2026-10-10T15:00:00.000Z', idAntigua],
    );
    await dataSource.query(
      'UPDATE "public"."sesion_entrenamiento" SET fecha = $1 WHERE id = $2',
      ['2026-11-20T18:30:00.000Z', idReciente],
    );

    return { cliente, token, idAntigua, idReciente };
  }

  it('lista sesiones en orden descendente con nombres y cargas reales (CA-009.1, CA-009.3)', async () => {
    const { cliente, token, idAntigua, idReciente } =
      await prepararClienteConSesiones();

    const res = await fx
      .http()
      .get(`/clientes/${cliente.id}/sesiones`)
      .set(auth(token))
      .expect(200);

    const historial = res.body as SesionHistorialDto[];
    expect(historial).toHaveLength(2);
    expect(historial[0].id).toBe(idReciente);
    expect(historial[0].dia_plan).toBe(2);
    expect(historial[0].ejercicios[0]).toEqual({
      ejercicio_id: ejercicioDia2.id,
      nombre: ejercicioDia2.nombre,
      series: 4,
      repeticiones: 8,
      carga_kg: 50,
    });

    expect(historial[1].id).toBe(idAntigua);
    expect(historial[1].ejercicios[0].carga_kg).toBe(62.5);
  });

  it('filtra por rango de fechas inclusivo (CA-009.2) y devuelve lista vacia si no hay sesiones (CA-009.4)', async () => {
    const { cliente, token, idReciente } = await prepararClienteConSesiones();

    const resMes = await fx
      .http()
      .get(`/clientes/${cliente.id}/sesiones`)
      .query({ desde: '2026-11-20', hasta: '2026-11-20' })
      .set(auth(token))
      .expect(200);

    const historialMes = resMes.body as SesionHistorialDto[];
    expect(historialMes).toHaveLength(1);
    expect(historialMes[0].id).toBe(idReciente);

    const resVacio = await fx
      .http()
      .get(`/clientes/${cliente.id}/sesiones`)
      .query({ desde: '2025-01-01', hasta: '2025-01-31' })
      .set(auth(token))
      .expect(200);

    expect(resVacio.body).toEqual([]);
  });

  it('rechaza con 400 cuando fecha desde es posterior a fecha hasta (CA-009.5)', async () => {
    const { cliente, token } = await prepararClienteConSesiones();

    const res = await fx
      .http()
      .get(`/clientes/${cliente.id}/sesiones`)
      .query({ desde: '2026-12-10', hasta: '2026-12-01' })
      .set(auth(token))
      .expect(400);

    expect((res.body as { message: string }).message).toContain(
      'no puede ser posterior',
    );
  });

  it('niega con 403 cuando un cliente intenta ver el historial de otro cliente (CA-009.7)', async () => {
    const { cliente } = await prepararClienteConSesiones();
    const otroCliente = await fx.createCliente('activo');
    const otroToken = await fx.login(otroCliente.email);

    await fx
      .http()
      .get(`/clientes/${cliente.id}/sesiones`)
      .set(auth(otroToken))
      .expect(403);
  });

  it('bloquea al cliente dado de baja con 403 pero conserva su historial para el entrenador (CA-009.8, E9, E12 corregido)', async () => {
    const { cliente, token, idReciente } = await prepararClienteConSesiones();

    await fx
      .http()
      .patch(`/users/${cliente.id}/estado`)
      .set(auth())
      .send({ estado: 'baja' })
      .expect(200);

    // El cliente dado de baja no puede consultar su historial (R8)
    await fx
      .http()
      .get(`/clientes/${cliente.id}/sesiones`)
      .set(auth(token))
      .expect(403);

    // El entrenador si puede consultar el historial conservado (E9, E12 corregido)
    const resEntrenador = await fx
      .http()
      .get(`/clientes/${cliente.id}/sesiones`)
      .set(auth())
      .expect(200);

    const historial = resEntrenador.body as SesionHistorialDto[];
    expect(historial).toHaveLength(2);
    expect(historial[0].id).toBe(idReciente);
  });

  it('rechaza peticiones sin token con 401 (E15) y protege inmutabilidad con 403 (CA-009.6, R7)', async () => {
    const { cliente, idReciente } = await prepararClienteConSesiones();

    await fx.http().get(`/clientes/${cliente.id}/sesiones`).expect(401);

    await fx
      .http()
      .patch(`/sesiones/${idReciente}`)
      .set(auth())
      .send({ carga_kg: 70 })
      .expect(403);
  });
});
