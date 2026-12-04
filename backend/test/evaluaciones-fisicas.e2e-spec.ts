import { INestApplication } from '@nestjs/common';
import { App } from 'supertest/types';
import { createTestApp, Fixtures } from './support/test-app';

interface EvaluacionRespuesta {
  id: number;
  cliente_id: number;
  fecha: string;
  peso_corporal_kg: number;
  cintura_cm: number | null;
  masa_magra_kg: number | null;
  notas: string | null;
}

interface EvolucionRespuesta {
  evaluaciones: EvaluacionRespuesta[];
  resumen_evolucion: {
    total_registros: number;
    peso_actual_kg: number | null;
    delta_peso_desde_inicio_kg: number | null;
    delta_peso_ultimo_cambio_kg: number | null;
    cintura_actual_cm: number | null;
    delta_cintura_desde_inicio_cm: number | null;
    masa_magra_actual_kg: number | null;
    delta_masa_magra_desde_inicio_kg: number | null;
  };
}

// CU11 (HU-011): Registro y seguimiento opcional de evolucion fisica (E20, R8).
describe('Evaluaciones fisicas - CU11 (e2e)', () => {
  let app: INestApplication<App>;
  let fx: Fixtures;
  let adminToken: string;

  beforeAll(async () => {
    app = await createTestApp();
    fx = new Fixtures(app);
    adminToken = await fx.entrenadorToken();
  });

  afterAll(async () => {
    await fx.cleanup();
    await app.close();
  });

  const auth = (token = adminToken) => ({ Authorization: `Bearer ${token}` });

  it('permite al cliente registrar mediciones opcionales y consultar su evolucion acumulada (E20)', async () => {
    const cliente = await fx.createCliente('activo');
    const token = await fx.login(cliente.email);

    // Estado inicial vacio: opcional, responde 200 con lista vacia.
    const resVacio = await fx
      .http()
      .get(`/clientes/${cliente.id}/evaluaciones`)
      .set(auth(token))
      .expect(200);
    expect((resVacio.body as EvolucionRespuesta).evaluaciones).toEqual([]);
    expect(
      (resVacio.body as EvolucionRespuesta).resumen_evolucion.total_registros,
    ).toBe(0);

    // Carga de 3 mediciones (78.5 -> 77.2 -> 76.8)
    const primera = await fx
      .http()
      .post(`/clientes/${cliente.id}/evaluaciones`)
      .set(auth(token))
      .send({
        peso_corporal_kg: 78.5,
        cintura_cm: 86,
        masa_magra_kg: 61.2,
        notas: '  Inicio del plan  ',
      })
      .expect(201);

    const cuerpoPrimera = primera.body as EvaluacionRespuesta;
    expect(cuerpoPrimera.peso_corporal_kg).toBe(78.5);
    expect(cuerpoPrimera.notas).toBe('Inicio del plan');
    expect(Number.isNaN(Date.parse(cuerpoPrimera.fecha))).toBe(false);

    await fx
      .http()
      .post(`/clientes/${cliente.id}/evaluaciones`)
      .set(auth(token))
      .send({ peso_corporal_kg: 77.2, cintura_cm: 84, masa_magra_kg: 62 })
      .expect(201);

    await fx
      .http()
      .post(`/clientes/${cliente.id}/evaluaciones`)
      .set(auth(token))
      .send({ peso_corporal_kg: 76.8, cintura_cm: 82, masa_magra_kg: 63.4 })
      .expect(201);

    const resEvolucion = await fx
      .http()
      .get(`/clientes/${cliente.id}/evaluaciones`)
      .set(auth(token))
      .expect(200);

    const evolucion = resEvolucion.body as EvolucionRespuesta;
    expect(evolucion.evaluaciones).toHaveLength(3);
    expect(evolucion.resumen_evolucion).toEqual({
      total_registros: 3,
      peso_actual_kg: 76.8,
      delta_peso_desde_inicio_kg: -1.7,
      delta_peso_ultimo_cambio_kg: -0.4,
      cintura_actual_cm: 82,
      delta_cintura_desde_inicio_cm: -4,
      masa_magra_actual_kg: 63.4,
      delta_masa_magra_desde_inicio_kg: 2.2,
    });
  });

  it('rechaza con 400 peso corporal <= 0 o con mas de un decimal', async () => {
    const cliente = await fx.createCliente('activo');
    const token = await fx.login(cliente.email);

    await fx
      .http()
      .post(`/clientes/${cliente.id}/evaluaciones`)
      .set(auth(token))
      .send({ peso_corporal_kg: 0 })
      .expect(400);

    await fx
      .http()
      .post(`/clientes/${cliente.id}/evaluaciones`)
      .set(auth(token))
      .send({ peso_corporal_kg: 76.85 })
      .expect(400);
  });

  it('garantiza privacidad total: 403 para otro cliente y 403 para entrenador/admin', async () => {
    const cliente = await fx.createCliente('activo');
    const otroCliente = await fx.createCliente('activo');
    const otroToken = await fx.login(otroCliente.email);

    await fx
      .http()
      .get(`/clientes/${cliente.id}/evaluaciones`)
      .set(auth(otroToken))
      .expect(403);

    await fx
      .http()
      .post(`/clientes/${cliente.id}/evaluaciones`)
      .set(auth(otroToken))
      .send({ peso_corporal_kg: 70 })
      .expect(403);

    // Decision 3A: 100% privada del cliente, el entrenador tampoco accede.
    await fx
      .http()
      .get(`/clientes/${cliente.id}/evaluaciones`)
      .set(auth(adminToken))
      .expect(403);
  });

  it('bloquea con 403 al cliente dado de baja (R8) y con 401 sin autenticacion (E15)', async () => {
    const cliente = await fx.createCliente('activo');
    const token = await fx.login(cliente.email);

    await fx
      .http()
      .patch(`/users/${cliente.id}/estado`)
      .set(auth(adminToken))
      .send({ estado: 'baja' })
      .expect(200);

    await fx
      .http()
      .get(`/clientes/${cliente.id}/evaluaciones`)
      .set(auth(token))
      .expect(403);

    await fx
      .http()
      .post(`/clientes/${cliente.id}/evaluaciones`)
      .set(auth(token))
      .send({ peso_corporal_kg: 75 })
      .expect(403);

    await fx.http().get(`/clientes/${cliente.id}/evaluaciones`).expect(401);
  });
});
