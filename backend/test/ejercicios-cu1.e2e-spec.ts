import { INestApplication } from '@nestjs/common';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { createTestApp, Fixtures } from './support/test-app';

interface EjercicioCatalogoBody {
  id: number;
  nombre: string;
  descripcion: string | null;
  imagen: string | null;
  grupo_muscular_id: number | null;
}

// CU1 / HU-001: consultar catalogo de ejercicios (GET /ejercicios?nombre=...).
describe('Consultar catalogo de ejercicios, CU1 (e2e)', () => {
  let app: INestApplication<App>;
  let fx: Fixtures;
  let adminToken: string;
  let clienteToken: string;
  let grupoId: number;
  let ejercicioConTilde: { id: number; nombre: string };
  let otroEjercicio: { id: number; nombre: string };

  beforeAll(async () => {
    app = await createTestApp();
    fx = new Fixtures(app);
    adminToken = await fx.entrenadorToken();
    const cliente = await fx.createCliente('activo');
    clienteToken = await fx.login(cliente.email);

    const grupo = await fx.createGrupo(adminToken);
    grupoId = grupo.id;

    const res1 = await fx
      .http()
      .post('/plan-entrenamiento/ejercicios')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        nombre: fx.unique('Extensión de tríceps'),
        grupoMuscularId: grupoId,
      })
      .expect(201);
    const body1 = res1.body as { id: number; nombre: string };
    fx.trackEjercicio(body1.id);
    ejercicioConTilde = body1;

    await app
      .get(DataSource)
      .query(`UPDATE "public"."ejercicio" SET descripcion = $1 WHERE id = $2`, [
        'Aislamiento en polea alta',
        body1.id,
      ]);

    const res2 = await fx
      .http()
      .post('/plan-entrenamiento/ejercicios')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        nombre: fx.unique('Sentadilla búlgara'),
        grupoMuscularId: grupoId,
      })
      .expect(201);
    const body2 = res2.body as { id: number; nombre: string };
    fx.trackEjercicio(body2.id);
    otroEjercicio = body2;
  });

  afterAll(async () => {
    await fx.cleanup();
    await app.close();
  });

  const admin = () => ({ Authorization: `Bearer ${adminToken}` });
  const cliente = () => ({ Authorization: `Bearer ${clienteToken}` });

  it('CA-001.1: GET /ejercicios sin filtro devuelve los ejercicios con descripcion, imagen y grupo_muscular_id', async () => {
    const res = await fx.http().get('/ejercicios').set(admin()).expect(200);
    const lista = res.body as EjercicioCatalogoBody[];

    expect(lista).toContainEqual({
      id: ejercicioConTilde.id,
      nombre: ejercicioConTilde.nombre,
      descripcion: 'Aislamiento en polea alta',
      imagen: null,
      grupo_muscular_id: grupoId,
    });
    expect(lista).toContainEqual({
      id: otroEjercicio.id,
      nombre: otroEjercicio.nombre,
      descripcion: null,
      imagen: null,
      grupo_muscular_id: grupoId,
    });
  });

  it('CA-001.2: GET /ejercicios?nombre= filtra sin distinguir mayusculas ni tildes', async () => {
    const res = await fx
      .http()
      .get('/ejercicios')
      .query({ nombre: `extension de triceps ${fx.tag}` })
      .set(admin())
      .expect(200);

    const lista = res.body as EjercicioCatalogoBody[];
    expect(lista).toHaveLength(1);
    expect(lista[0]).toEqual({
      id: ejercicioConTilde.id,
      nombre: ejercicioConTilde.nombre,
      descripcion: 'Aislamiento en polea alta',
      imagen: null,
      grupo_muscular_id: grupoId,
    });
  });

  it('CA-001.3: GET /ejercicios?nombre= devuelve lista vacia cuando no hay coincidencias', async () => {
    const res = await fx
      .http()
      .get('/ejercicios')
      .query({ nombre: `inexistente-${fx.tag}` })
      .set(admin())
      .expect(200);

    expect(res.body).toEqual([]);
  });

  it('CA-001.4 (E15): GET /ejercicios sin token responde 401', () => {
    return fx.http().get('/ejercicios').expect(401);
  });

  it('CA-001.5: GET /ejercicios con token de cliente responde 403 con mensaje explicito', async () => {
    const res = await fx.http().get('/ejercicios').set(cliente()).expect(403);
    expect((res.body as { message: string }).message).toBe(
      'El catálogo de ejercicios es exclusivo para entrenadores.',
    );
  });
  it('CA-001.2: escapa comodines % y _ y encuentra nombres con mayusculas acentuadas y ñ', async () => {
    const resConEne = await fx
      .http()
      .post('/plan-entrenamiento/ejercicios')
      .set(admin())
      .send({
        nombre: fx.unique('Puño cerrado con balón'),
        grupoMuscularId: grupoId,
      })
      .expect(201);
    const conEne = resConEne.body as { id: number; nombre: string };
    fx.trackEjercicio(conEne.id);

    // Mayusculas acentuadas en la query
    const porMayuscula = await fx
      .http()
      .get('/ejercicios')
      .query({ nombre: `EXTENSIÓN DE TRÍCEPS ${fx.tag}` })
      .set(admin())
      .expect(200);
    expect(porMayuscula.body as EjercicioCatalogoBody[]).toHaveLength(1);

    // Letra ñ tratada igual en JS y Postgres
    const porEne = await fx
      .http()
      .get('/ejercicios')
      .query({ nombre: `puño cerrado con balon ${fx.tag}` })
      .set(admin())
      .expect(200);
    const listaEne = porEne.body as EjercicioCatalogoBody[];
    expect(listaEne).toHaveLength(1);
    expect(listaEne[0].id).toBe(conEne.id);

    // % y _ no actuan como comodines de LIKE
    const porPorcentaje = await fx
      .http()
      .get('/ejercicios')
      .query({ nombre: '%' })
      .set(admin())
      .expect(200);
    const idsPorcentaje = (porPorcentaje.body as EjercicioCatalogoBody[]).map(
      (e) => e.id,
    );
    expect(idsPorcentaje).not.toContain(ejercicioConTilde.id);
    expect(idsPorcentaje).not.toContain(otroEjercicio.id);

    const porGuionBajo = await fx
      .http()
      .get('/ejercicios')
      .query({ nombre: '____' })
      .set(admin())
      .expect(200);
    const idsGuionBajo = (porGuionBajo.body as EjercicioCatalogoBody[]).map(
      (e) => e.id,
    );
    expect(idsGuionBajo).not.toContain(ejercicioConTilde.id);
    expect(idsGuionBajo).not.toContain(otroEjercicio.id);
  });
});
