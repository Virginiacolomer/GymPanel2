# HU-006: Crear y asignar plan de entrenamiento (CU6)

| Campo | Valor |
|---|---|
| Caso de uso | CU6 Crear y asignar plan de entrenamiento |
| Contexto | Planes |
| Responsable | Virginia (backend, Persona 4) y Elbi (frontend, Persona 5) |
| Prioridad | Alta |
| Puntos de historia | A definir en Planning Poker |
| Estado | Backend en `develop` · Frontend implementado (`feature/CU-06-07-planes-frontend`) |
| Rama | Backend: `feature/CU-06-planes-backend` (PR #8 a `develop`) · Frontend: `feature/CU-06-07-planes-frontend` |

## Historia

Como **entrenador** quiero **armar un plan de entrenamiento organizado por días con sus ejercicios planificados y prescripciones (series, repeticiones y carga opcional en kg), y asignárselo a un cliente activo** para **que cuente con una rutina personalizada lista para ejecutar y registrar sus sesiones**.

## Reglas y escenarios que cubre

- Reglas: R3, R4, R6, R9, R10, R11. Decisión del Paso 12 (c): los planes no se editan, se reemplazan.
- Escenarios: E1, E3, E5, E7, E16.

## Criterios de aceptación (EARS)

- **CA-006.1** Cuando el entrenador selecciona un cliente ACTIVO, define un nombre de plan, configura una cantidad de días menor o igual a los días por semana del cliente (3 o 5) con al menos un ejercicio planificado por día y confirma, entonces el sistema debe crear el plan en estado VIGENTE y mostrarlo en el perfil del cliente (R4, E1).
- **CA-006.2** Cuando el entrenador asigna un plan nuevo a un cliente que ya tiene un plan vigente, entonces el sistema debe pasar el plan anterior a REEMPLAZADO y dejar el nuevo como único plan vigente (R10, R11, E16).
- **CA-006.3** Si el plan tiene más días que los días por semana del cliente, entonces el sistema debe rechazar la operación sin guardar nada e informar el motivo (R4, E3).
- **CA-006.4** Si el mismo ejercicio aparece más de una vez en el plan, entonces el sistema debe rechazar el plan e informar que el ejercicio ya está incluido (R6, E5).
- **CA-006.5** Si un cliente intenta crear o asignar un plan, entonces el sistema debe rechazarlo por falta de permisos e informar "No tenés permiso para crear planes" (R3, E7).
- **CA-006.6** Si el cliente está en estado CREADO o BAJA, entonces el sistema debe rechazar la asignación e informar que el cliente debe estar activo (R9).
- **CA-006.7** Si una prescripción tiene series o repeticiones que no son enteros mayores que 0, o una carga negativa, entonces el sistema debe rechazar el plan e informar el dato inválido (Paso 12, integridad).

## Pruebas de usuario

### Escenario 1: Asignación exitosa (CA-006.1, E1)
- **Dado** que Martín y Ana (ACTIVA, 5 días por semana, sin plan) existen
- **Cuando** Martín crea "Hipertrofia 5 días" con 5 días y se lo asigna a Ana
- **Entonces** el plan queda VIGENTE y Ana lo ve en su perfil

### Escenario 2: Reemplazo de plan (CA-006.2, E16)
- **Dado** que Tomás tiene el plan vigente "Fuerza 3 días"
- **Cuando** Martín le asigna un plan nuevo de 3 días
- **Entonces** el nuevo queda VIGENTE y "Fuerza 3 días" pasa a REEMPLAZADO

### Escenario 3: Más días que los del cliente (CA-006.3, E3)
- **Dado** que Tomás va 3 días por semana
- **Cuando** Martín intenta asignarle un plan de 5 días
- **Entonces** el sistema lo rechaza y no asigna nada

### Escenario 4: Ejercicio repetido (CA-006.4, E5)
- **Dado** que Martín arma un plan
- **Cuando** agrega Sentadilla en el Día 1 y otra vez en el Día 3
- **Entonces** el sistema rechaza el guardado: "El ejercicio Sentadilla ya está en el plan"

### Escenario 5: Cliente sin permiso (CA-006.5, E7)
- **Dado** que Tomás inició sesión como cliente
- **Cuando** intenta crear un plan
- **Entonces** el sistema responde "No tenés permiso para crear planes"

### Escenario 6: Cliente no activo (CA-006.6)
- **Dado** un cliente en CREADO o BAJA
- **Cuando** Martín intenta asignarle un plan
- **Entonces** el sistema lo rechaza: el cliente debe estar activo

## Fuera de alcance

- Editar un plan ya asignado (decisión c: se reemplaza).

## Dudas abiertas

- ~~R11: ¿un plan puede estar asignado a más de un cliente?~~ **Resuelta (decisión del equipo):** sí. Se mantienen las plantillas (`predeterminado`) y cada cliente tiene su propia asignación con estado VIGENTE/REEMPLAZADO. R11 queda cubierta porque un plan que es el vigente de algún cliente no se puede eliminar: el entrenador primero le asigna otro.
- Código HTTP de los rechazos por regla de negocio: hoy responden **400** (formato de error de Nest, sección 4.9 de `AGENTS.md`); el contrato del Paso 11 pide **422**. Lo decide la sección 1 para todo el backend.

## Trazabilidad

Backend en la rama `feature/CU-06-planes-backend` (PR #8). Unitarios en `backend/src/contexts/planes/domain/` y `backend/src/contexts/planes/application/`; e2e en `backend/test/planes-cu6.e2e-spec.ts` y `backend/test/planes.e2e-spec.ts`. Se corren con `npm test` y `npm run test:e2e` (CI en cada PR).

Frontend en la rama `feature/CU-06-07-planes-frontend` (ruta `/crear-plan`, componente `FormularioPlanCu6Component` + `CrearPlan` + `PlanService.crearYAsignarPlan`). Unitarios en `frontend/src/app/features/planes/services/plan.service.spec.ts` y `frontend/src/app/features/planes/pages/crear-plan/crear-plan.spec.ts` (Vitest: `npm test -- --watch=false`).

| Criterio | Rama / Commit | Evidencia de testing |
|---|---|---|
| CA-006.1 (R4, E1) | Back: `6deba8a` POST /planes · `9df7524` R4 · Front: `feature/CU-06-07-planes-frontend` (`7463999`, `e1686f8`) | Back: e2e `planes-cu6`, unit `plan-entrenamiento.spec` · Front: `plan.service.spec.ts` ("CA-006.1: crearYAsignarPlan envia POST /planes...") y `crear-plan.spec.ts` ("CA-006.1: crea y asigna un plan en estado VIGENTE...") |
| CA-006.2 (R10, R11, E16) | Back: `aa8cebe` · `b24ee3e` · `d5b538c` · Front: `feature/CU-06-07-planes-frontend` (`7463999`, `e1686f8`) | Back: unit `asignacion-de-plan.spec`, e2e `planes-cu6` y `planes` · Front: `plan.service.spec.ts` ("CA-006.2: getPlanByUserId...") y `crear-plan.spec.ts` ("CA-006.2 (R10, E16): advierte y requiere confirmación explícita...") |
| CA-006.3 (R4, E3) | Back: `9df7524` · `d5b538c` · Front: `feature/CU-06-07-planes-frontend` (`7463999`, `e1686f8`) | Back: unit `plan-entrenamiento.spec`, e2e `planes-cu6` · Front: `plan.service.spec.ts` ("CA-006.3 / CA-006.5: propaga errores 400, 403 y 422...") y `crear-plan.spec.ts` ("CA-006.3 (R4, E3): limita dinámicamente los días según dias_semana...", "CA-006.3 (DT-16): informa cuando el cliente activo no tiene dias_semana cargados...") |
| CA-006.4 (R6, E5) | Back: `ca9d2d3` · `2885694` · Front: `feature/CU-06-07-planes-frontend` (`7463999`, `e1686f8`) | Back: unit `semana-de-entrenamiento.spec`, e2e `planes-cu6` · Front: `crear-plan.spec.ts` ("CA-006.4 (R6, E5): evita duplicar ejercicios entre días...") |
| CA-006.5 (R3, E7) | Back: `6deba8a` · `2885694` · Front: `feature/CU-06-07-planes-frontend` (`7463999`, `e1686f8`) | Back: e2e `planes-cu6` (403/401) · Front: `authGuard` (`role: 'ENTRENADOR'`) y `crear-plan.spec.ts` ("CA-006.5 / Paso 12: muestra literalmente el error 403 o 422...") |
| CA-006.6 (R9) | Back: `aa8cebe` · `b24ee3e` · Front: `feature/CU-06-07-planes-frontend` (`7463999`, `e1686f8`) | Back: unit `asignacion-de-plan.spec`, e2e `planes-cu6` y `planes` · Front: `crear-plan.spec.ts` ("CA-006.6: solicita solo clientes en estado ACTIVO y filtra cualquier cliente dado de BAJA") |
| CA-006.7 (integridad) | Back: `ca9d2d3` · `6deba8a` · Front: `feature/CU-06-07-planes-frontend` (`7463999`, `e1686f8`) | Back: unit `prescripcion.spec`, e2e `planes-cu6` · Front: `crear-plan.spec.ts` ("CA-006.7: bloquea envío con series <= 0, repeticiones no enteras o carga negativa") |

## Decisiones técnicas (backend)

| # | Decide | Opción elegida | Alternativas descartadas | Justificación |
|---|---|---|---|---|
| 1 | ¿Dónde vive la asignación y su estado (R10)? | Tabla propia de Planes, `asignacion_plan` (cliente, plan, VIGENTE/REEMPLAZADO, desde, hasta), con índice único parcial: un solo VIGENTE por cliente. | (a) Estado dentro del plan, un plan por cliente, como en el diagrama del Paso 7. (b) Dejar la columna `user.plan_entrenamiento_id`. | Decisión del equipo: se mantienen las plantillas y una misma plantilla se asigna a varios clientes. Conserva el historial que Sesiones necesita (una sesión vieja sigue apuntando a su plan) y la base garantiza R10 aunque fallara el código. |
| 2 | ¿Qué pasa con el plan anterior? | Pasa a REEMPLAZADO y se conserva; un plan que es historial de un cliente no se puede borrar. | Borrar el plan editado anterior (comportamiento previo). | R10, E16 y la decisión (c) del Paso 12. Cambio de comportamiento explícito, con su e2e. |
| 3 | ¿Cómo se modela la prescripción? | VO `Prescripcion` (series × repeticiones × carga opcional en kg) y columna `prescripciones`. | Seguir con texto libre ("4x8"). | Paso 7 (Cantidad > 0, Peso ≥ 0) y CA-006.7: el back valida números, no texto. El texto viejo se conserva para las pantallas actuales (DT-14). |
| 4 | ¿R6 vale por día o por plan? | Por plan completo. | Por día (redacción literal de R6). | E5 y CA-006.4 rechazan Sentadilla en el Día 1 y en el Día 3. Se pide corregir la redacción de R6 en la Parte 1. |
| 5 | ¿Quién valida R4 y de dónde salen los días del cliente? | La entidad `PlanEntrenamiento.verificarDiasDelCliente`, con los días que da Usuarios por el puerto `UsuariosQuery.buscarClienteParaPlan`. | Validar en el controller o leer la tabla de usuarios desde Planes. | Regla de negocio en el dominio (`AGENTS.md` 3.5) y contextos integrados por puertos (3.3). Clientes sin `dias_semana` cargado no se validan (DT-16). |
| 6 | ¿Cómo se evita un estado a medias y el choque de asignaciones simultáneas? | Unit of Work (`UnidadDeTrabajoPlanes`): guardar el plan, reemplazar el vigente y asignar el nuevo en una sola transacción, con un bloqueo por cliente. | Capturar el error del índice único y responder 409 (el usuario reintenta y quedan planes sueltos). | CA-006.3 ("sin guardar nada"). La medición de carga mostró 3772 errores 500 de 4410 sin esto; con el cambio, 0 errores (ver `docs/metricas/okrs-y-mediciones.md`). |
| 7 | ¿Qué contrato expone CU6? | `POST /planes` en snake_case (Paso 11), sin el prefijo `/api`. Las rutas de `/plan-entrenamiento` siguen. | Reusar las rutas viejas. | El front de Elbi consume el contrato del Paso 11. El prefijo global y el formato de error los decide la sección 1 para todo el backend. |
| 8 | ¿Cómo se nombra el ejercicio repetido (E5) si Planes solo guarda ids? | Puerto `EjerciciosQuery.buscarNombrePorId`; el dominio sigue usando ids. | Copiar el nombre del ejercicio dentro del plan. | Los contextos se referencian solo por id (Paso 4); el nombre es del catálogo de Ejercicios. |
| 9 | ¿Cómo responde el 403 con el texto de E7? | Decorador `@MensajeSinPermiso` por ruta en Auth. | Cambiar el mensaje genérico para todas las rutas. | Cumple E7 sin cambiar las demás respuestas. |
| 10 | ¿Cómo sabe Sesiones (CU8) si el cliente tiene plan vigente? | Puerto `PlanesQuery.buscarPlanVigente` (sin frameworks, `contrato.ts`). | Que Sesiones lea `asignacion_plan` o `user.plan_entrenamiento_id`. | Primer consumidor real (Victoria). Respeta las fronteras de contexto. |
