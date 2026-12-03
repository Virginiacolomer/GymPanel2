import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { AuthStateService, CurrentUser } from '../../../../core/services/auth-state.service';
import { ClienteItem, UsuarioService } from '../../../usuarios/services/usuario.service';
import { SesionHistorialResponse } from '../../models/sesion.model';
import { SesionService } from '../../services/sesion.service';
import { HistorialSesionesPage } from './historial-sesiones';

describe('HistorialSesionesPage (CU9)', () => {
  const sesionesMock: SesionHistorialResponse[] = [
    {
      id: 10,
      cliente_id: 7,
      plan_id: 2,
      dia_plan: 1,
      fecha: '2026-11-20T18:00:00.000Z',
      ejercicios: [
        {
          ejercicio_id: 1,
          nombre: 'SENTADILLA',
          series: 4,
          repeticiones: 8,
          carga_kg: 62.5,
        },
      ],
    },
  ];

  function configurar(user: CurrentUser) {
    const userSignal = signal<CurrentUser | null>(user);
    const authStateMock = {
      currentUser: userSignal.asReadonly(),
      getCurrentUser: () => userSignal(),
    };
    const sesionServiceMock = {
      obtenerHistorial: vi.fn().mockReturnValue(of(sesionesMock)),
    };
    const clientesMock: ClienteItem[] = [
      { id: 7, nombre: 'Tomás', apellido: 'Ferreyra', dni: '123', email: 't@m.com', estado: 'activo' },
      { id: 9, nombre: 'Carlos', apellido: 'Díaz', dni: '456', email: 'c@m.com', estado: 'baja' },
    ];
    const usuarioServiceMock = {
      getClientes: vi.fn().mockReturnValue(of(clientesMock)),
    };

    TestBed.configureTestingModule({
      imports: [HistorialSesionesPage],
      providers: [
        provideRouter([]),
        { provide: AuthStateService, useValue: authStateMock },
        { provide: SesionService, useValue: sesionServiceMock },
        { provide: UsuarioService, useValue: usuarioServiceMock },
      ],
    });

    const fixture: ComponentFixture<HistorialSesionesPage> =
      TestBed.createComponent(HistorialSesionesPage);
    fixture.detectChanges();

    return { fixture, component: fixture.componentInstance, sesionServiceMock, usuarioServiceMock };
  }

  it('carga automaticamente el historial del cliente autenticado (CA-009.1, CA-009.3)', () => {
    const { fixture, sesionServiceMock } = configurar({
      id: '7',
      email: 'tomas@mail.com',
      role: 'CLIENTE',
    });

    expect(sesionServiceMock.obtenerHistorial).toHaveBeenCalledWith(7, {
      desde: undefined,
      hasta: undefined,
    });
    expect(fixture.nativeElement.querySelectorAll('.session-card').length).toBe(1);
    expect(fixture.nativeElement.querySelector('#historial-cliente')).toBeNull();
  });

  it('valida en cliente que fecha desde no sea posterior a fecha hasta (CA-009.5)', () => {
    const { fixture, component, sesionServiceMock } = configurar({
      id: '7',
      email: 'tomas@mail.com',
      role: 'CLIENTE',
    });

    sesionServiceMock.obtenerHistorial.mockClear();
    component.filtroForm.patchValue({ desde: '2026-12-10', hasta: '2026-12-01' });
    component.aplicarFiltro();
    fixture.detectChanges();

    expect(sesionServiceMock.obtenerHistorial).not.toHaveBeenCalled();
    const error = fixture.nativeElement.querySelector('[data-testid="error-historial"]');
    expect(error?.textContent).toContain('no puede ser posterior');
  });

  it('permite al entrenador seleccionar clientes (incluidos dados de baja) y filtrar por fechas (CA-009.2, CA-009.8)', () => {
    const { fixture, component, sesionServiceMock, usuarioServiceMock } = configurar({
      id: '1',
      email: 'admin@gympanel.com',
      role: 'ENTRENADOR',
    });

    expect(usuarioServiceMock.getClientes).toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('#historial-cliente')).not.toBeNull();

    component.filtroForm.patchValue({
      clienteId: 9,
      desde: '2026-11-01',
      hasta: '2026-11-30',
    });
    component.aplicarFiltro();
    fixture.detectChanges();

    expect(sesionServiceMock.obtenerHistorial).toHaveBeenLastCalledWith(9, {
      desde: '2026-11-01',
      hasta: '2026-11-30',
    });
  });

  it('muestra tal cual el mensaje de error devuelto por el backend (Paso 12)', () => {
    const { fixture, component, sesionServiceMock } = configurar({
      id: '7',
      email: 'tomas@mail.com',
      role: 'CLIENTE',
    });

    sesionServiceMock.obtenerHistorial.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 403,
            error: { message: 'El cliente está dado de baja' },
          }),
      ),
    );

    component.aplicarFiltro();
    fixture.detectChanges();

    const error = fixture.nativeElement.querySelector('[data-testid="error-historial"]');
    expect(error?.textContent).toContain('El cliente está dado de baja');
  });
});
