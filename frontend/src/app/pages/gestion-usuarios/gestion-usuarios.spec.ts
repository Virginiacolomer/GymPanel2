import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { vi } from 'vitest';

import { GestionUsuarios } from './gestion-usuarios';
import { ClienteItem } from '../../features/usuarios/models/usuario.model';
import { environment } from '../../../environments/environment';

const api = environment.apiBaseUrl.replace(/\/+$/, '');

const cliente = (estado: ClienteItem['estado'], id = 1): ClienteItem => ({
  id,
  nombre: 'Tomas',
  apellido: 'Ferreyra',
  dni: '30111222',
  email: `tomas${id}@mail.com`,
  estado,
});

describe('GestionUsuarios (gestion de clientes, CU3)', () => {
  let component: GestionUsuarios;
  let fixture: ComponentFixture<GestionUsuarios>;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GestionUsuarios],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(GestionUsuarios);
    component = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  it('carga todos los clientes al iniciar', () => {
    http.expectOne(`${api}/clientes`).flush([cliente('activo')]);
    expect(component.users.length).toBe(1);
  });

  it('al elegir un estado, pide los clientes filtrados al backend', () => {
    http.expectOne(`${api}/clientes`).flush([]);
    component.onEstadoChange('baja');
    http.expectOne(`${api}/clientes?estado=baja`).flush([cliente('baja')]);
    expect(component.users[0].estado).toBe('baja');
  });

  it('muestra la accion que corresponde a cada estado', () => {
    http.expectOne(`${api}/clientes`).flush([]);
    expect(component.accionPara(cliente('creado')).destino).toBe('activo');
    expect(component.accionPara(cliente('activo')).destino).toBe('baja');
    expect(component.accionPara(cliente('baja')).destino).toBe('activo');
    expect(component.accionPara(cliente('activo')).etiqueta).toBe('Dar de baja');
    expect(component.accionPara(cliente('baja')).etiqueta).toBe('Reactivar');
  });

  it('dar de baja pide confirmacion y envia el nuevo estado', () => {
    http.expectOne(`${api}/clientes`).flush([cliente('activo')]);
    vi.spyOn(window, 'confirm').mockReturnValue(true);

    component.ejecutarAccion(cliente('activo'));

    const req = http.expectOne(`${api}/users/1/estado`);
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual({ estado: 'baja' });
    req.flush(cliente('baja'));
    http.expectOne(`${api}/clientes`).flush([cliente('baja')]);
  });

  it('si no se confirma la baja, no se envia nada', () => {
    http.expectOne(`${api}/clientes`).flush([cliente('activo')]);
    vi.spyOn(window, 'confirm').mockReturnValue(false);
    component.ejecutarAccion(cliente('activo'));
    http.expectNone(`${api}/users/1/estado`);
  });

  it('muestra el mensaje de error tal como lo devuelve el backend', () => {
    http.expectOne(`${api}/clientes`).flush([cliente('creado')]);
    component.ejecutarAccion(cliente('creado'));
    http
      .expectOne(`${api}/users/1/estado`)
      .flush(
        { message: 'No se puede pasar un cliente de creado a baja.', statusCode: 400 },
        { status: 400, statusText: 'Bad Request' },
      );
    expect(component.statusMessage).toBe('No se puede pasar un cliente de creado a baja.');
  });

  it('muestra el DNI formateado con puntos en la tabla y permite buscarlo con o sin puntos', () => {
    http.expectOne(`${api}/clientes`).flush([cliente('activo')]);
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('30.111.222');

    component.onFilterInput('30.111.222');
    expect(component.filteredUsers.length).toBe(1);

    component.onFilterInput('30111222');
    expect(component.filteredUsers.length).toBe(1);
  });
});

