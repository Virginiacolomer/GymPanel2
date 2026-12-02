import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PlanVigenteParaSesion, RegistrarSesionRequest } from '../../models/sesion.model';
import { FormularioSesionComponent } from './formulario-sesion';

const planMock: PlanVigenteParaSesion = {
  plan_id: 21,
  nombre: 'Fuerza 2 días',
  cantidad_dias: 2,
  dias: [
    {
      numero_dia: 1,
      ejercicios: [
        {
          ejercicio_id: 10,
          nombre: 'Press banca',
          series: 4,
          repeticiones: 8,
          carga_kg: 60,
        },
        {
          ejercicio_id: 11,
          nombre: 'Dominadas',
          series: 3,
          repeticiones: 10,
          carga_kg: null,
        },
      ],
    },
    {
      numero_dia: 2,
      ejercicios: [
        {
          ejercicio_id: 20,
          nombre: 'Sentadilla',
          series: 4,
          repeticiones: 6,
          carga_kg: 80,
        },
      ],
    },
  ],
};

describe('FormularioSesionComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FormularioSesionComponent],
    }).compileComponents();
  });

  function crearComponente(guardando = false) {
    const fixture = TestBed.createComponent(FormularioSesionComponent);
    fixture.componentRef.setInput('plan', planMock);
    fixture.componentRef.setInput('guardando', guardando);
    fixture.detectChanges();
    return { fixture, component: fixture.componentInstance };
  }

  it('precarga el día 1 con los ejercicios y prescripciones del plan vigente', () => {
    const { component } = crearComponente();

    expect(component.diaSeleccionado()).toBe(1);
    expect(component.ejercicios()).toHaveLength(2);
    expect(component.ejercicios()[0]).toMatchObject({
      ejercicioId: 10,
      nombre: 'Press banca',
      incluido: true,
      series: 4,
      repeticiones: 8,
      cargaKg: 60,
    });
    expect(component.puedeGuardar()).toBe(true);
  });

  it('cambia de día y actualiza los ejercicios mostrados', () => {
    const { component, fixture } = crearComponente();

    component.seleccionarDia(2);
    fixture.detectChanges();

    expect(component.diaSeleccionado()).toBe(2);
    expect(component.ejercicios()).toHaveLength(1);
    expect(component.ejercicios()[0].nombre).toBe('Sentadilla');
  });

  it('emite solo los ejercicios incluidos cuando se registra una sesión parcial (decisión 2A)', () => {
    const { component } = crearComponente();
    const emitSpy = vi.fn<(payload: RegistrarSesionRequest) => void>();
    component.sesionEnviada.subscribe(emitSpy);

    component.toggleIncluido(11);
    component.actualizarCampo(10, 'cargaKg', '65');
    component.enviar();

    expect(emitSpy).toHaveBeenCalledTimes(1);
    expect(emitSpy).toHaveBeenCalledWith({
      dia_plan: 1,
      ejercicios: [
        { ejercicio_id: 10, series: 4, repeticiones: 8, carga_kg: 65 },
      ],
    });
  });

  it('bloquea el envío si la carga es negativa, series <= 0 o no queda ningún ejercicio seleccionado', () => {
    const { component } = crearComponente();
    const emitSpy = vi.fn();
    component.sesionEnviada.subscribe(emitSpy);

    component.actualizarCampo(10, 'cargaKg', '-5');
    expect(component.puedeGuardar()).toBe(false);
    expect(component.erroresPorEjercicio().get(10)?.cargaKg).toBeTruthy();

    component.actualizarCampo(10, 'cargaKg', '60');
    component.actualizarCampo(10, 'series', '0');
    expect(component.puedeGuardar()).toBe(false);
    expect(component.erroresPorEjercicio().get(10)?.series).toBeTruthy();

    component.actualizarCampo(10, 'series', '4');
    component.toggleIncluido(10);
    component.toggleIncluido(11);
    expect(component.cantidadIncluidos()).toBe(0);
    expect(component.puedeGuardar()).toBe(false);

    component.enviar();
    expect(emitSpy).not.toHaveBeenCalled();
  });

  it('deshabilita el guardado mientras guardando es true (decisión 1A)', () => {
    const { component, fixture } = crearComponente(true);
    const boton = fixture.nativeElement.querySelector('button[type="submit"]') as HTMLButtonElement;

    expect(component.puedeGuardar()).toBe(false);
    expect(boton.disabled).toBe(true);
  });
});
