import { AsignacionDePlan, ClienteDePlan } from './asignacion-de-plan';
import {
  AsignacionYaReemplazadaError,
  ClienteNoActivoError,
} from './errores-planes';

const ayer = new Date('2026-11-30T10:00:00.000Z');
const hoy = new Date('2026-12-01T10:00:00.000Z');

const tomas: ClienteDePlan = { id: 1, activo: true, diasPorSemana: 3 };
const fuerza3Dias = 10;
const planNuevo = 20;

const vigenteDeTomas = () =>
  AsignacionDePlan.reconstruir({
    id: 100,
    clienteId: tomas.id,
    planId: fuerza3Dias,
    estado: 'VIGENTE',
    desde: ayer,
    hasta: null,
  });

describe('AsignacionDePlan', () => {
  it('E1: a un cliente activo sin plan se le asigna uno VIGENTE', () => {
    const { nueva, reemplazada } = AsignacionDePlan.reasignar(
      tomas,
      null,
      planNuevo,
      hoy,
    );

    expect(reemplazada).toBeNull();
    expect(nueva).not.toBeNull();
    expect(nueva?.clienteId).toBe(tomas.id);
    expect(nueva?.planId).toBe(planNuevo);
    expect(nueva?.estado).toBe('VIGENTE');
    expect(nueva?.desde).toBe(hoy);
    expect(nueva?.hasta).toBeNull();
  });

  it('R10 / E16: el plan vigente pasa a REEMPLAZADO y el nuevo queda vigente', () => {
    const vigente = vigenteDeTomas();

    const { nueva, reemplazada } = AsignacionDePlan.reasignar(
      tomas,
      vigente,
      planNuevo,
      hoy,
    );

    expect(reemplazada).toBe(vigente);
    expect(vigente.estado).toBe('REEMPLAZADO');
    expect(vigente.hasta).toBe(hoy);
    expect(nueva?.estado).toBe('VIGENTE');
    expect(nueva?.planId).toBe(planNuevo);
  });

  it('asignar el mismo plan que ya esta vigente no cambia nada', () => {
    const vigente = vigenteDeTomas();

    const resultado = AsignacionDePlan.reasignar(
      tomas,
      vigente,
      fuerza3Dias,
      hoy,
    );

    expect(resultado).toEqual({ nueva: null, reemplazada: null });
    expect(vigente.estado).toBe('VIGENTE');
  });

  it('R9 / CA-006.6: no se asigna plan a un cliente CREADO o dado de BAJA', () => {
    const noActivo: ClienteDePlan = {
      id: 2,
      activo: false,
      diasPorSemana: 3,
    };

    expect(() =>
      AsignacionDePlan.reasignar(noActivo, null, planNuevo, hoy),
    ).toThrow(new ClienteNoActivoError());
  });

  it('una asignacion REEMPLAZADA no se vuelve a reemplazar', () => {
    const reemplazada = AsignacionDePlan.reconstruir({
      id: 100,
      clienteId: tomas.id,
      planId: fuerza3Dias,
      estado: 'REEMPLAZADO',
      desde: ayer,
      hasta: ayer,
    });

    expect(() =>
      AsignacionDePlan.reasignar(tomas, reemplazada, planNuevo, hoy),
    ).toThrow(AsignacionYaReemplazadaError);
  });
});
