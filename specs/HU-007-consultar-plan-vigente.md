# HU-007: Consultar plan de entrenamiento vigente (CU7)

| Campo | Valor |
|---|---|
| Caso de uso | CU7 Consultar plan de entrenamiento |
| Contexto | Planes |
| Responsable | Elbi (Persona 5) |
| Prioridad | Alta |
| Puntos de historia | A definir en Planning Poker |
| Estado | Frontend implementado (`feature/CU-06-07-planes-frontend`) |
| Rama | `feature/CU-06-07-planes-frontend` |

## Historia

Como **cliente** quiero **consultar mi plan vigente, viendo cada día con sus ejercicios planificados (nombre, imagen, descripción y prescripción), sin poder modificarlo** para **saber exactamente qué rutina tengo que hacer en cada jornada**.

## Reglas y escenarios que cubre

- Reglas: R1, R8.
- Escenarios: E6, E13.

## Criterios de aceptación (EARS)

- **CA-007.1** Cuando un cliente activo consulta su plan y tiene un plan vigente, entonces el sistema debe mostrar el plan organizado por número de día, con cada ejercicio planificado, su imagen, descripción y prescripción (series, repeticiones y carga sugerida) (CU7).
- **CA-007.2** Mientras un cliente activo no tenga plan vigente, el sistema debe informarle que todavía no tiene un plan asignado por su entrenador (CU7, E13).
- **CA-007.3** Si un cliente intenta modificar las series, repeticiones, carga o ejercicios de su plan, entonces el sistema debe rechazar el cambio e informar "No podés modificar tu plan" (R1, E6).
- **CA-007.4** Si un cliente dado de baja intenta consultar su plan, entonces el sistema debe bloquear el acceso e informar que está dado de baja (R8).
- **CA-007.5** Si un cliente intenta consultar el plan de otro cliente, entonces el sistema debe negarle el acceso.
- **CA-007.6** Cuando un entrenador consulta el plan de un cliente, entonces el sistema debe mostrarle el plan vigente de ese cliente.

## Pruebas de usuario

### Escenario 1: Consulta del plan vigente (CA-007.1)
- **Dado** que Tomás está activo con el plan "Fuerza 3 días" (Día 1: Sentadilla 4×8 con 60 kg; Día 2: Press de banca 4×8 con 50 kg; Día 3: Peso muerto 3×6 con 80 kg)
- **Cuando** entra a su plan
- **Entonces** ve los 3 días con cada ejercicio, su imagen y su prescripción, en modo solo lectura

### Escenario 2: Cliente sin plan (CA-007.2, E13)
- **Dado** que Lucía está activa pero sin plan
- **Cuando** entra a su plan
- **Entonces** ve un mensaje que le informa que todavía no tiene un plan asignado

### Escenario 3: Intento de modificación (CA-007.3, E6)
- **Dado** que Tomás ve su plan
- **Cuando** intenta cambiar Sentadilla de 4×8 a 3×10
- **Entonces** la pantalla no lo permite y ante un pedido directo el sistema responde "No podés modificar tu plan"

### Escenario 4: Cliente de baja (CA-007.4)
- **Dado** que Carlos está dado de baja
- **Cuando** intenta ver su plan
- **Entonces** el sistema bloquea el acceso e informa que está dado de baja

## Fuera de alcance

- Historial de planes reemplazados.

## Trazabilidad

Frontend en la rama `feature/CU-06-07-planes-frontend` (ruta `/mi-plan`, `MiPlan` + `EditorSemanaComponent` en modo solo lectura + `PlanService.getMyPlan`). Unitarios en `frontend/src/app/features/planes/services/plan.service.spec.ts` y `frontend/src/app/features/planes/pages/mi-plan/mi-plan.spec.ts` (Vitest: `npm test -- --watch=false`).

| Criterio | Rama / Commit | Evidencia de testing |
|---|---|---|
| CA-007.1 | `feature/CU-06-07-planes-frontend` | `plan.service.spec.ts` ("CA-007.1: getMyPlan consulta GET /plan-entrenamiento/mio") · `mi-plan.spec.ts` ("CA-007.1: muestra el Plan Vigente organizado por días con nombre, imagen, descripción opcional y prescripción") |
| CA-007.2 (E13) | `feature/CU-06-07-planes-frontend` | `mi-plan.spec.ts` ("CA-007.2 (E13): muestra estado vacío controlado cuando el backend responde plan: null" y "...cuando el backend responde 404 Not Found") |
| CA-007.3 (R1, E6) | `feature/CU-06-07-planes-frontend` | `mi-plan.spec.ts` ("CA-007.3 (R1, E6): la consulta es estrictamente de solo lectura sin controles de edición ni eliminación") |
| CA-007.4 (R8) | `feature/CU-03-estado-cliente` (back) · `feature/CU-06-07-planes-frontend` (front) | Back: `test/clientes.e2e-spec.ts` · Front: `mi-plan.spec.ts` ("CA-007.4 / CA-007.5 (R8): ante 403 (cliente BAJA o acceso ajeno) muestra error literal y no renderiza plan") |
| CA-007.5 | `feature/CU-06-07-planes-frontend` | Front consume exclusivamente `/plan-entrenamiento/mio` (identidad por JWT, sin `clienteId` por URL) y `mi-plan.spec.ts` verifica manejo de 403 |
| CA-007.6 | Existente en `develop` (`/ver-plan`) | `ver-plan.spec.ts` y `backend/test/planes.e2e-spec.ts` |

## Decisiones técnicas (frontend)

| # | Decide | Opción elegida | Alternativas descartadas | Justificación |
|---|---|---|---|---|
| 1 | ¿Qué endpoint consume `/mi-plan`? | Opción 1A: `GET /plan-entrenamiento/mio` (sin modificar backend), manejando tanto `plan === null` (200) como `404` para E13 y resolviendo nombre/imagen/descripción vía `EjercicioService.getCatalogoGruposMusculares()`. | Crear un endpoint nuevo en backend (`GET /planes/vigente`) dentro de la rama frontend. | Respeta el alcance frontend-only acordado y las fronteras de contexto (`PlanService` + `EjercicioService`), dejando el front preparado para un contrato 404 futuro. |
