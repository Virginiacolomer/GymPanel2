import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { EjercicioService } from './ejercicio.service';
import { environment } from '../../../../environments/environment';

describe('EjercicioService - CU1 listarCatalogo', () => {
    let service: EjercicioService;
    let httpMock: HttpTestingController;
    const apiBase = environment.apiBaseUrl.replace(/\/+$/, '');

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [provideHttpClient(), provideHttpClientTesting(), EjercicioService],
        });
        service = TestBed.inject(EjercicioService);
        httpMock = TestBed.inject(HttpTestingController);
    });

    afterEach(() => {
        httpMock.verify();
    });

    it('CA-001.1: consulta GET /ejercicios sin filtro y mapea descripcion, imagen y grupoMuscularId', () => {
        let resultado: unknown;
        service.listarCatalogo().subscribe((items) => (resultado = items));

        const req = httpMock.expectOne(`${apiBase}/ejercicios`);
        expect(req.request.method).toBe('GET');
        req.flush([
            {
                id: 1,
                nombre: 'PRESS DE BANCA',
                descripcion: 'Empuje horizontal',
                imagen: 'https://ejemplo.test/press.png',
                grupo_muscular_id: 2,
            },
        ]);

        expect(resultado).toEqual([
            {
                id: 1,
                nombre: 'PRESS DE BANCA',
                descripcion: 'Empuje horizontal',
                imagenUrl: 'https://ejemplo.test/press.png',
                grupoMuscularId: 2,
            },
        ]);
    });

    it('CA-001.2: envia el parametro query nombre cuando se indica un filtro', () => {
        service.listarCatalogo('  press  ').subscribe();

        const req = httpMock.expectOne(
            (r) => r.url === `${apiBase}/ejercicios` && r.params.get('nombre') === 'press',
        );
        expect(req.request.method).toBe('GET');
        req.flush([]);
    });
});
