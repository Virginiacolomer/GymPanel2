# HU-010: Calculadora de carga máxima y cargas equivalentes (CU10)

| Campo | Valor |
|---|---|
| Caso de uso | CU10 Calcular 1RM |
| Contexto | Sesiones (cálculo en el frontend, sin persistencia) |
| Responsable | Lourdes (Persona 7) |
| Prioridad | Media |
| Puntos de historia | A definir en Planning Poker |
| Estado | Implementada, en revisión |
| Rama | `feature/CU-09-10-11-historial-1rm-evolucion` |

## Historia

Como **cliente** quiero **estimar mi fuerza máxima (1RM) a partir de una serie realizada** para **saber qué carga usar cuando el plan me pide un número de repeticiones diferente al que venía haciendo**.

## Criterios de aceptación (EARS)

- **CA-010.1** El sistema debe calcular el 1RM teórico con la fórmula de Epley: 1RM = carga × (1 + repeticiones / 30).
- **CA-010.2** El sistema debe redondear el 1RM y cada carga sugerida hacia abajo al múltiplo de 2,5 kg más cercano, para que sean armables con discos reales.
- **CA-010.3** El sistema debe limitar la estimación a ejercicios multiarticulares básicos (Press de banca plano, Sentadilla trasera, Peso muerto convencional, Press militar), con carga mayor que 0 kg.
- **CA-010.4** El sistema debe aceptar solo repeticiones enteras positivas; el rango preciso es de 1 a 10.
- **CA-010.5** Si el cliente ingresa exactamente 1 repetición, entonces el sistema debe tomar el 1RM igual a la carga levantada.
- **CA-010.6** Cuando se obtiene el 1RM, entonces el sistema debe mostrar la tabla de cargas para 1 RM (100 %), 3 RM (93 %), 5 RM (87 %), 8 RM (80 %), 10 RM (75 %) y 12 RM (70 %), con el mismo redondeo.
- **CA-010.7** La interfaz debe resaltar la fila de la tabla que coincide con las repeticiones ingresadas.
- **CA-010.8** Si se ingresan más de 10 repeticiones, entonces el sistema debe calcular igual pero mostrar la advertencia "La fórmula de Epley pierde precisión clínica con más de 10 repeticiones".
- **CA-010.9** La interfaz debe mostrar siempre el aviso de que los cálculos son orientativos y no reemplazan el criterio del entrenador.
- **CA-010.10** El cálculo debe resolverse en el frontend, sin guardar datos ni depender de la red.

## Pruebas de usuario

Ver el informe (Parte 2, HU-010): 80 kg × 6 → 1RM 95 kg y 75 kg para 8 repeticiones (E19 propuesto); 100 kg × 1 → 1RM 100 kg; 40 kg × 14 → 57,5 kg con advertencia; carga vacía o no positiva; aviso de supervisión.

## Trazabilidad

| Criterio | Rama / Commit | Evidencia de testing |
|---|---|---|
| CA-010.1 a CA-010.10 | `feature/CU-09-10-11-historial-1rm-evolucion` (`6e2393b`) | `calculadora-1rm.model.spec.ts`; `tabla-cargas-rm.spec.ts`; `calculadora-1rm.spec.ts` |
