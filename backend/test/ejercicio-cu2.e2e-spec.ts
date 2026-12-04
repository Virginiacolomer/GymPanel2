import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import {
  ALMACENAMIENTO_IMAGENES,
  type AlmacenamientoImagenes,
} from '../src/contexts/ejercicios';
import { Fixtures } from './support/test-app';

// PNG de 1x1 valido para probar el alta completa sin depender de Supabase Storage.
const PNG_1X1 = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  'base64',
);

interface EjercicioRegistradoBody {
  id: number;
  nombre: string;
  descripcion: string | null;
  imagen: string;
  grupo_muscular_id: number;
  message: string;
}

interface ErrorBody {
  message: string | string[];
  statusCode: number;
}

// CU2 / HU-002: registrar ejercicio con imagen obligatoria (POST /ejercicios)
// y bloquear eliminacion de ejercicios en uso (DELETE /ejercicios/:id).
describe('Registrar y gestionar ejercicios, CU2 (e2e)', () => {
  let app: INestApplication<App>;
  let fx: Fixtures;
  let adminToken: string;
  let clienteToken: string;
  let grupoId: number;

  const storageDoble: AlmacenamientoImagenes = {
    subirImagen: (ejercicioId) =>
      Promise.resolve(`https://storage.test/ejercicios/${ejercicioId}-e2e.png`),
    eliminarImagen: () => Promise.resolve(),
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(ALMACENAMIENTO_IMAGENES)
      .useValue(storageDoble)
      .compile();

    app = moduleRef.createNestApplication<INestApplication<App>>();
    configureApp(app);
    await app.init();

    fx = new Fixtures(app);
    adminToken = await fx.entrenadorToken();
    const cliente = await fx.createCliente('activo');
    clienteToken = await fx.login(cliente.email);
    const grupo = await fx.createGrupo(adminToken);
    grupoId = grupo.id;
  });

  afterAll(async () => {
    await fx.cleanup();
    await app.close();
  });

  const admin = () => ({ Authorization: `Bearer ${adminToken}` });
  const cliente = () => ({ Authorization: `Bearer ${clienteToken}` });

  it('CA-002.1: POST /ejercicios registra con imagen valida (201) y aparece en el catalogo', async () => {
    const nombre = fx.unique('Remo con barra');

    const res = await fx
      .http()
      .post('/ejercicios')
      .set(admin())
      .field('nombre', nombre)
      .field('descripcion', 'Traccion horizontal para espalda')
      .field('grupo_muscular_id', String(grupoId))
      .attach('imagen', PNG_1X1, {
        filename: 'remo.png',
        contentType: 'image/png',
      })
      .expect(201);

    const body = res.body as EjercicioRegistradoBody;
    fx.trackEjercicio(body.id);

    expect(body).toEqual({
      id: expect.any(Number),
      nombre: nombre.toUpperCase(),
      descripcion: 'Traccion horizontal para espalda',
      imagen: `https://storage.test/ejercicios/${body.id}-e2e.png`,
      grupo_muscular_id: grupoId,
      message: 'Ejercicio registrado correctamente.',
    });

    const catalogo = await fx
      .http()
      .get('/ejercicios')
      .query({ nombre })
      .set(admin())
      .expect(200);

    expect(catalogo.body).toContainEqual({
      id: body.id,
      nombre: nombre.toUpperCase(),
      descripcion: 'Traccion horizontal para espalda',
      imagen: `https://storage.test/ejercicios/${body.id}-e2e.png`,
      grupo_muscular_id: grupoId,
    });
  });

  it('CA-002.2 (E14): POST /ejercicios sin imagen responde 400 con mensaje exacto y no guarda nada', async () => {
    const nombreSinImagen = fx.unique('Sin imagen');

    const res = await fx
      .http()
      .post('/ejercicios')
      .set(admin())
      .field('nombre', nombreSinImagen)
      .field('grupo_muscular_id', String(grupoId))
      .expect(400);

    const body = res.body as ErrorBody;
    expect(body.message).toBe('El ejercicio necesita una imagen');

    const catalogo = await fx
      .http()
      .get('/ejercicios')
      .query({ nombre: nombreSinImagen })
      .set(admin())
      .expect(200);
    expect(catalogo.body).toEqual([]);
  });

  it('CA-002.3: POST /ejercicios rechaza formato invalido (PDF) o archivo mayor a 5 MB', async () => {
    const resPdf = await fx
      .http()
      .post('/ejercicios')
      .set(admin())
      .field('nombre', fx.unique('Zancadas pdf'))
      .field('grupo_muscular_id', String(grupoId))
      .attach('imagen', Buffer.from('%PDF-1.4'), {
        filename: 'ficha.pdf',
        contentType: 'application/pdf',
      })
      .expect(400);
    expect((resPdf.body as ErrorBody).message).toContain('JPG, PNG o WEBP');

    const imagenGrande = Buffer.alloc(5 * 1024 * 1024 + 1, 1);
    const resGrande = await fx
      .http()
      .post('/ejercicios')
      .set(admin())
      .field('nombre', fx.unique('Zancadas grande'))
      .field('grupo_muscular_id', String(grupoId))
      .attach('imagen', imagenGrande, {
        filename: 'grande.jpg',
        contentType: 'image/jpeg',
      })
      .expect(400);
    expect((resGrande.body as ErrorBody).message).toContain('5 MB');
  });

  it('CA-002.4: POST /ejercicios rechaza nombre vacio (400) y duplicado (409)', async () => {
    await fx
      .http()
      .post('/ejercicios')
      .set(admin())
      .field('nombre', '')
      .field('grupo_muscular_id', String(grupoId))
      .attach('imagen', PNG_1X1, {
        filename: 'vacio.png',
        contentType: 'image/png',
      })
      .expect(400);

    const nombre = fx.unique('Sentadilla duplicada');
    const creado = await fx
      .http()
      .post('/ejercicios')
      .set(admin())
      .field('nombre', nombre)
      .field('grupo_muscular_id', String(grupoId))
      .attach('imagen', PNG_1X1, {
        filename: 'sentadilla.png',
        contentType: 'image/png',
      })
      .expect(201);
    fx.trackEjercicio((creado.body as EjercicioRegistradoBody).id);

    await fx
      .http()
      .post('/ejercicios')
      .set(admin())
      .field('nombre', `  ${nombre.toLowerCase()}  `)
      .field('grupo_muscular_id', String(grupoId))
      .attach('imagen', PNG_1X1, {
        filename: 'sentadilla2.png',
        contentType: 'image/png',
      })
      .expect(409);
  });

  it('CA-002.5: DELETE /ejercicios/:id rechaza con 409 si el ejercicio esta en un plan y permite borrar si no esta en uso', async () => {
    const enUso = await fx.createEjercicio(adminToken, grupoId);
    await fx.createPlan(adminToken, enUso.id);

    const resConflicto = await fx
      .http()
      .delete(`/ejercicios/${enUso.id}`)
      .set(admin())
      .expect(409);
    expect((resConflicto.body as ErrorBody).message).toContain('en uso');

    const libre = await fx.createEjercicio(adminToken, grupoId);
    await fx.http().delete(`/ejercicios/${libre.id}`).set(admin()).expect(200);
  });

  it('CA-002.6 (E15): POST y DELETE /ejercicios sin token responden 401', async () => {
    await fx.http().post('/ejercicios').expect(401);
    await fx.http().delete('/ejercicios/1').expect(401);
  });

  it('CA-002.7: POST y DELETE /ejercicios con rol cliente responden 403', async () => {
    await fx
      .http()
      .post('/ejercicios')
      .set(cliente())
      .field('nombre', fx.unique('Cliente intento'))
      .field('grupo_muscular_id', String(grupoId))
      .attach('imagen', PNG_1X1, {
        filename: 'img.png',
        contentType: 'image/png',
      })
      .expect(403);

    await fx.http().delete('/ejercicios/1').set(cliente()).expect(403);
  });
});
